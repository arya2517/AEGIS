import React, { useEffect, useRef, useState } from 'react';
import { useVoice } from '../hooks/useVoice';
import { sendChatMessage } from '../api/chat.api';
import { useAuth } from '../hooks/useAuth';
import VoiceEnrollment from '../components/voice/VoiceEnrollment';

export default function VoicePage() {
  const { user } = useAuth();
  const { isListening, isProcessing, isSpeaking, transcript, error, status, isSupported, voiceProfileReady, startListening, stopListening, speak, stopSpeaking, clearTranscript } = useVoice(undefined, { userId: user?.id });
  const [ttsText, setTtsText] = useState('Hello Arya! I am AEGIS, your personal AI assistant. Voice synthesis is fully operational.');
  const [assistantReply, setAssistantReply] = useState(null);
  const [sending, setSending] = useState(false);
  const lastSubmittedTranscript = useRef('');

  const currentTranscript = transcript;

  useEffect(() => {
    if (!currentTranscript) {
      lastSubmittedTranscript.current = '';
      return undefined;
    }
    if (lastSubmittedTranscript.current === currentTranscript) return undefined;

    lastSubmittedTranscript.current = currentTranscript;
    let isActive = true;
    setSending(true);
    setAssistantReply(null);
    sendChatMessage(currentTranscript)
      .then((res) => {
        if (!isActive) return;
        const reply = res?.data?.response || res?.response || 'Received message.';
        setAssistantReply(reply);
        speak(reply);
      })
      .catch((requestError) => {
        if (isActive) setAssistantReply(`AEGIS could not answer: ${requestError.message}`);
      })
      .finally(() => {
        if (isActive) setSending(false);
      });
    return () => { isActive = false; };
  }, [currentTranscript, speak]);

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Voice Interface</h2>
      <p style={{ color: '#ccc' }}>
        Speaker verification and speech transcription run locally in your browser. AEGIS sends the approved transcript to your configured AI provider and can speak the reply.
      </p>

      <VoiceEnrollment />

      {/* Voice status */}
      {error && (
        <div style={{ backgroundColor: '#2a1414', border: '1px solid #7a2222', padding: '1rem 1.25rem', borderRadius: '8px', color: '#ff8585', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: '1.5' }}>
          <strong>⚠️ {error}</strong>
        </div>
      )}

      {!isSupported && (
        <div style={{ backgroundColor: '#2a1414', color: '#ff3c3c', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          Local voice recording is not supported by this browser. Please use a current Chrome or Edge browser.
        </div>
      )}

      {/* Speech-to-Text Section */}
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0 }}>Verified voice chat</h3>
        <p style={{ color: '#999', fontSize: '0.9rem', lineHeight: 1.5 }}>
          {voiceProfileReady
            ? 'Record a short message, then select the microphone again. AEGIS checks your voice before transcribing it.'
            : 'Enroll your voice profile above to enable voice input.'}
        </p>
        
        <div style={{ textAlign: 'center', margin: '2rem 0' }}>
          <button 
            onClick={isListening ? stopListening : startListening}
            disabled={!isSupported || isProcessing || !voiceProfileReady}
            title={isListening ? 'Finish recording and verify speaker' : 'Start a local voice recording'}
            style={{ 
              fontSize: '2rem', 
              padding: '2rem', 
              borderRadius: '50%',
              backgroundColor: isListening ? '#ff3c3c' : '#7c3cff',
              color: 'white',
              border: 'none',
              cursor: isSupported ? 'pointer' : 'not-allowed',
              animation: isListening ? 'pulse 1.5s infinite' : 'none',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 15px rgba(124, 60, 255, 0.4)'
            }}
          >
            {isProcessing ? '…' : isListening ? '🛑' : '🎤'}
          </button>
          <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#888' }}>
            {isProcessing ? (status || 'Checking your voice…') : isListening ? 'Listening locally — select the button again when done.' : status || 'Click the microphone to record'}
          </div>
        </div>

        {/* Live Transcript Display */}
        <div style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '6px', border: '1px solid #1e1f2a', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.85rem', color: '#888' }}>RECOGNIZED TRANSCRIPT:</strong>
            {currentTranscript && (
              <button 
                onClick={clearTranscript}
                style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                Clear
              </button>
            )}
          </div>
          <p style={{ minHeight: '1.5em', margin: 0, color: '#3cff9b', fontSize: '1.05rem', fontWeight: 500 }}>
            {currentTranscript || "Waiting for speech..."}
          </p>
        </div>

        {sending && <p className="voice-reply-status" role="status" aria-live="polite">Voice matched. AEGIS is preparing an answer…</p>}

        {assistantReply && (
          <div style={{ marginTop: '1.5rem', backgroundColor: '#0c121d', padding: '1rem', borderRadius: '6px', border: '1px solid #1c2b48' }}>
            <div style={{ color: '#3ca8ff', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>AEGIS Voice Response:</div>
            <p style={{ margin: 0, color: '#e0e0e0', lineHeight: '1.5' }}>{assistantReply}</p>
          </div>
        )}
      </div>

      {/* Text-to-Speech Section */}
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>Native Text-to-Speech (TTS)</h3>
          <span style={{ fontSize: '0.8rem', backgroundColor: '#18241d', color: '#3cff9b', padding: '0.2rem 0.6rem', borderRadius: '12px' }}>
            100% Local • Works in Brave
          </span>
        </div>

        <textarea 
          value={ttsText} 
          onChange={(e) => setTtsText(e.target.value)}
          placeholder="Type something for AEGIS to speak..."
          rows="3"
          style={{ width: '100%', padding: '0.75rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px', resize: 'vertical', boxSizing: 'border-box' }}
        />
        <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
          <button 
            onClick={() => speak(ttsText)} 
            disabled={!ttsText || isSpeaking}
            style={{ 
              backgroundColor: (!ttsText || isSpeaking) ? '#383a48' : '#7c3cff', 
              color: 'white', 
              padding: '0.6rem 1.5rem', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: (ttsText && !isSpeaking) ? 'pointer' : 'not-allowed',
              fontWeight: 'bold'
            }}
          >
            {isSpeaking ? 'Speaking...' : '🔊 Speak'}
          </button>
          <button 
            onClick={stopSpeaking} 
            disabled={!isSpeaking}
            style={{ 
              backgroundColor: '#1e1f2a', 
              color: '#ff5c5c', 
              padding: '0.6rem 1.25rem', 
              border: 'none', 
              borderRadius: '4px', 
              cursor: isSpeaking ? 'pointer' : 'not-allowed' 
            }}
          >
            Stop
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(255, 60, 60, 0.7); }
          70% { box-shadow: 0 0 0 20px rgba(255, 60, 60, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 60, 60, 0); }
        }
      `}</style>
    </div>
  );
}
