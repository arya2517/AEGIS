import React, { useState } from 'react';
import { useVoice } from '../hooks/useVoice';
import { sendChatMessage } from '../api/chat.api';

export default function VoicePage() {
  const { isListening, isSpeaking, transcript, error, isSupported, startListening, stopListening, speak, stopSpeaking } = useVoice();
  const [ttsText, setTtsText] = useState('');
  
  const handleSendToChat = async () => {
    if (transcript) {
      try {
        await sendChatMessage(transcript);
        // Optionally handle success
      } catch (err) {
        console.error('Failed to send to chat:', err);
      }
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Voice</h2>
      {!isSupported && <div style={{ color: 'red', marginBottom: '1rem' }}>Speech recognition is not supported in this browser.</div>}
      {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <h3>Microphone</h3>
        <div style={{ textAlign: 'center', margin: '2rem 0' }}>
          <button 
            onClick={isListening ? stopListening : startListening}
            disabled={!isSupported}
            style={{ 
              fontSize: '2rem', 
              padding: '2rem', 
              borderRadius: '50%',
              backgroundColor: isListening ? '#ff3c3c' : '#7c3cff',
              color: 'white',
              border: 'none',
              cursor: isSupported ? 'pointer' : 'not-allowed',
              animation: isListening ? 'pulse 1.5s infinite' : 'none'
            }}
          >
            🎤
          </button>
        </div>
        <div style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '4px', marginBottom: '1rem' }}>
          <strong>Live Transcript:</strong>
          <p style={{ minHeight: '1.5em', margin: '0.5rem 0 0 0', color: '#3cff9b' }}>{transcript || "Waiting for speech..."}</p>
        </div>
        <button 
          onClick={handleSendToChat} 
          disabled={!transcript}
          style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: transcript ? 'pointer' : 'not-allowed' }}
        >
          Send to Chat
        </button>
      </div>

      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px', marginTop: '2rem' }}>
        <h3>Text-to-Speech Demo</h3>
        <textarea 
          value={ttsText} 
          onChange={(e) => setTtsText(e.target.value)}
          placeholder="Type something for AEGIS to say..."
          rows="3"
          style={{ width: '100%', padding: '0.5rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px', resize: 'vertical' }}
        />
        <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
          <button 
            onClick={() => speak(ttsText)} 
            disabled={!ttsText || isSpeaking}
            style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: (ttsText && !isSpeaking) ? 'pointer' : 'not-allowed' }}
          >
            Speak
          </button>
          <button 
            onClick={stopSpeaking} 
            disabled={!isSpeaking}
            style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: isSpeaking ? 'pointer' : 'not-allowed' }}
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
