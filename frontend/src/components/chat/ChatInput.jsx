import React, { useState } from 'react';
import { useVoice } from '../../hooks/useVoice';

export default function ChatInput({ onSend, disabled }) {
  const [text, setText] = useState('');
  const { isListening, transcript, isSupported, startListening, stopListening } = useVoice();

  // When voice transcript changes, update text field
  React.useEffect(() => {
    if (transcript) setText(transcript);
  }, [transcript]);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSend(text.trim());
      setText('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoiceToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className="chat-input-container">
      <div className="chat-input-wrapper">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AEGIS anything..."
          disabled={disabled}
          rows={1}
        />
        <div className="chat-input-actions">
          <button
            className={`btn-voice ${isListening ? 'listening' : ''}`}
            onClick={handleVoiceToggle}
            disabled={!isSupported || disabled}
            title={isSupported ? (isListening ? 'Stop listening' : 'Start voice input') : 'Speech recognition not supported in this browser'}
          >
            {isListening ? '⏹' : '🎙'}
          </button>
          <button className="btn-send" onClick={handleSend} disabled={!text.trim() || disabled}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
