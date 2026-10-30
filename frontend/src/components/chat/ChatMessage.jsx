import React, { useState } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

export default function ChatMessage({ message, onSpeak, isSpeaking }) {
  const { type, text, timestamp } = message;
  const [copied, setCopied] = useState(false);

  const typeClass = type === 'user' ? 'user-message'
    : type === 'assistant' ? 'assistant-message'
    : type === 'error' ? 'error-message'
    : 'system-message';

  const hasCode = text && text.includes('```');
  const time = timestamp ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  const handleCopyMessage = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (type === 'system') {
    return <div className="chat-message system-message"><p>{text}</p></div>;
  }

  return (
    <div className={`chat-message ${typeClass} ${hasCode ? 'has-code' : ''}`}>
      {type === 'assistant' && <div className="message-label">AEGIS</div>}
      {type === 'user' && <div className="message-label" style={{ textAlign: 'right' }}>You</div>}
      <div className="message-content">
        {type === 'assistant' ? (
          <MarkdownRenderer content={text} />
        ) : (
          <div className="user-message-text">{text}</div>
        )}
        <div className="message-meta">
          {type === 'assistant' && (
            <button
              className="btn-msg-action"
              onClick={handleCopyMessage}
              title={copied ? 'Copied!' : 'Copy full response'}
            >
              {copied ? '✓ Copied' : '📋 Copy'}
            </button>
          )}
          {onSpeak && (
            <button className="btn-speak btn-msg-action" onClick={onSpeak} title={isSpeaking ? 'Stop speaking' : 'Read aloud'}>
              {isSpeaking ? '⏹ Stop' : '🔊 Listen'}
            </button>
          )}
          <span className="message-time">{time}</span>
        </div>
      </div>
    </div>
  );
}
