import React from 'react';

export default function ChatMessage({ message, onSpeak, isSpeaking }) {
  const { type, text, timestamp } = message;

  const typeClass = type === 'user' ? 'user-message'
    : type === 'assistant' ? 'assistant-message'
    : type === 'error' ? 'error-message'
    : 'system-message';

  const time = timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  if (type === 'system') {
    return <div className="chat-message system-message"><p>{text}</p></div>;
  }

  return (
    <div className={`chat-message ${typeClass}`}>
      {type === 'assistant' && <div className="message-label">AEGIS</div>}
      {type === 'user' && <div className="message-label" style={{ textAlign: 'right' }}>You</div>}
      <div className="message-content">
        <p>{text}</p>
        <div className="message-meta">
          {onSpeak && (
            <button className="btn-speak" onClick={onSpeak} title={isSpeaking ? 'Stop speaking' : 'Read aloud'}>
              {isSpeaking ? '⏹' : '🔊'}
            </button>
          )}
          <span className="message-time">{time}</span>
        </div>
      </div>
    </div>
  );
}
