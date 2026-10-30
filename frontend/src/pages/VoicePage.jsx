import React, { useState } from 'react';
import { useVoice } from '../hooks/useVoice';
import { sendChatMessage } from '../api/chat.api';

export default function VoicePage() {
  const { isListening, isSpeaking, transcript, error, isSupported, startListening, stopListening, speak, stopSpeaking } = useVoice();
  const [ttsText, setTtsText] = useState('Hello Arya! I am AEGIS, your personal AI assistant. Voice synthesis is fully operational.');
  const [assistantReply, setAssistantReply] = useState(null);
  const [sending, setSending] = useState(false);
  const [manualTranscript, setManualTranscript] = useState('');

  const currentTranscript = transcript || manualTranscript;

  const handleSendToChat = async () => {
    if (!currentTranscript) return;
    setSending(true);
    try {
      const res = await sendChatMessage(currentTranscript);
      const reply = res?.data?.response || res?.response || 'Received message.';
      setAssistantReply(reply);
      // Auto speak the response
      speak(reply);
    } catch (err) {
      console.error('Failed to send to chat:', err);
    } finally {
      setSending(false);
    }
  };

  const handleSimulateVoice = (phrase) => {
    setManualTranscript(phrase);
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Voice Interface</h2>
      <p style={{ color: '#ccc' }}>
        AEGIS bidirectional voice communication using Web Speech STT (Speech-to-Text) and native speech synthesis (Text-to-Speech).
      </p>

      {/* Error alert with browser guidance */}
      {error && (
        <div style={{ backgroundColor: '#2a1414', border: '1px solid #7a2222', padding: '1rem 1.25rem', borderRadius: '8px', color: '#ff8585', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: '1.5' }}>
          <strong>⚠️ {error}</strong>
          <div style={{ marginTop: '0.5rem', color: '#ffb3b3', fontSize: '0.85rem' }}>
            <strong>Why did this happen?</strong> Your browser (Brave) blocks Google's cloud speech recognition servers by default for privacy.
            <br />• <strong>To use live mic STT:</strong> Open <a href="http://localhost:5173/voice" target="_blank" rel="noreferrer" style={{ color: '#3cff9b' }}>http://localhost:5173/voice</a> in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>, or enable speech services in <code>brave://settings/privacy</code>.
            <br />• <strong>Text-to-Speech (TTS)</strong> below works 100% locally in Brave right now without any external network dependency.
          </div>
        </div>
      )}

      {!isSupported && (
        <div style={{ backgroundColor: '#2a1414', color: '#ff3c3c', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          Web Speech Recognition is not supported by this browser. Please use Google Chrome or Microsoft Edge.
        </div>
      )}

      {/* Speech-to-Text Section */}
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0 }}>Microphone Speech Recognition (STT)</h3>
        
        <div style={{ textAlign: 'center', margin: '2rem 0' }}>
          <button 
            onClick={isListening ? stopListening : startListening}
            disabled={!isSupported}
            title={isListening ? 'Click to stop listening' : 'Click to start voice recognition'}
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
            {isListening ? '🛑' : '🎤'}
          </button>
          <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#888' }}>
            {isListening ? 'Listening for your voice...' : 'Click the microphone to speak'}
          </div>
        </div>

        {/* Live Transcript Display */}
        <div style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '6px', border: '1px solid #1e1f2a', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.85rem', color: '#888' }}>RECOGNIZED TRANSCRIPT:</strong>
            {currentTranscript && (
              <button 
                onClick={() => setManualTranscript('')} 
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

        {/* Quick Voice Simulation Buttons for testing */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.8rem', color: '#888' }}>Simulate Voice:</span>
          {['Hello AEGIS', 'What is your system status?', 'Tell me a quick productivity tip'].map((phrase) => (
            <button
              key={phrase}
              onClick={() => handleSimulateVoice(phrase)}
              style={{
                backgroundColor: '#1e1f2a',
                color: '#ccc',
                border: '1px solid #2e2f3d',
                padding: '0.35rem 0.75rem',
                borderRadius: '14px',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              💬 "{phrase}"
            </button>
          ))}
        </div>

        <button 
          onClick={handleSendToChat} 
          disabled={!currentTranscript || sending}
          style={{ 
            backgroundColor: (!currentTranscript || sending) ? '#383a48' : '#7c3cff', 
            color: 'white', 
            padding: '0.6rem 1.5rem', 
            border: 'none', 
            borderRadius: '4px', 
            cursor: (!currentTranscript || sending) ? 'not-allowed' : 'pointer',
            fontWeight: 'bold'
          }}
        >
          {sending ? 'Sending to AEGIS...' : 'Send to Chat & Speak Response 🔊'}
        </button>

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
