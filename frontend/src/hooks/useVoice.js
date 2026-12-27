import { useState, useCallback, useRef, useEffect } from 'react';
import {
  compareVoiceEmbeddings,
  createVoiceEmbedding,
  getVoiceProfile,
  startVoiceRecording,
  transcribeVoiceSample,
  VOICE_MATCH_THRESHOLD
} from '../services/voiceRecognition';

export function useVoice(onTranscript, { userId } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('');
  const [voiceProfileReady, setVoiceProfileReady] = useState(() => Boolean(getVoiceProfile(userId)?.embedding));
  const [lastSimilarity, setLastSimilarity] = useState(null);
  const isSupported = typeof navigator !== 'undefined'
    && !!navigator.mediaDevices?.getUserMedia
    && typeof window !== 'undefined'
    && !!window.MediaRecorder
    && !!(window.AudioContext || window.webkitAudioContext)
    && !!(window.OfflineAudioContext || window.webkitOfflineAudioContext);
  const recordingRef = useRef(null);
  const synthRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const handleVoiceProfileChange = (event) => {
      if (event.detail?.userId === userId) setVoiceProfileReady(Boolean(event.detail.hasProfile));
    };
    window.addEventListener('aegis:voice-profile-change', handleVoiceProfileChange);
    return () => window.removeEventListener('aegis:voice-profile-change', handleVoiceProfileChange);
  }, [userId]);

  useEffect(() => () => recordingRef.current?.cancel(), []);

  const startListening = useCallback(async () => {
    if (!isSupported) {
      setError('Local microphone recording is not supported in this browser.');
      return;
    }
    if (!voiceProfileReady) {
      setError('Enroll your voice on the Voice page before using voice input.');
      return;
    }

    setError(null);
    setTranscript('');
    setLastSimilarity(null);
    try {
      recordingRef.current = await startVoiceRecording(setStatus);
      setIsListening(true);
    } catch (err) {
      setError(err.message || 'Could not start the microphone.');
      setStatus('');
    }
  }, [isSupported, voiceProfileReady]);

  const stopListening = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) return;

    recordingRef.current = null;
    setIsListening(false);
    setIsProcessing(true);
    setError(null);
    setStatus('Checking the speaker locally…');
    try {
      const blob = await new Promise((resolve, reject) => {
        recording.result.then(resolve, reject);
        recording.stop();
      });
      const [embedding, profile] = await Promise.all([
        createVoiceEmbedding(blob, (progress) => setStatus(progress.message || `Loading speaker model: ${progress.percent ?? 0}%`)),
        Promise.resolve(getVoiceProfile(userId))
      ]);
      const similarity = compareVoiceEmbeddings(embedding, profile?.embedding);
      setLastSimilarity(similarity);
      if (!profile?.embedding || similarity < VOICE_MATCH_THRESHOLD) {
        setError('Voice not recognized. AEGIS did not use this audio. Try again in a quiet place or re-enroll your voice.');
        setStatus('Speaker check failed.');
        return;
      }

      setStatus('Voice matched. Transcribing locally…');
      const spokenText = await transcribeVoiceSample(blob, (progress) => {
        setStatus(progress.message || `Loading transcription model: ${progress.percent ?? 0}%`);
      });
      if (!spokenText) {
        setError('Your voice matched, but no words were detected. Please try again.');
        setStatus('');
        return;
      }
      setTranscript(spokenText);
      setStatus(`Voice matched (${Math.round(similarity * 100)}%).`);
      onTranscriptRef.current?.(spokenText);
    } catch (err) {
      setError(err.message || 'Voice recognition failed. Please try again.');
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  }, [userId]);

  const speak = useCallback((text) => {
    if (!synthRef.current) { setError('Speech synthesis not supported'); return; }
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthRef.current.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const clearTranscript = useCallback(() => setTranscript(''), []);

  return {
    isListening,
    isProcessing,
    isSpeaking,
    transcript,
    error,
    status,
    lastSimilarity,
    voiceProfileReady,
    isSupported,
    clearTranscript,
    startListening,
    stopListening,
    speak,
    stopSpeaking
  };
}
