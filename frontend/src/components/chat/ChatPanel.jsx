import React, { useEffect, useRef } from 'react';
import { useChat } from '../../hooks/useChat';
import { useVoice } from '../../hooks/useVoice';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';

export default function ChatPanel() {
  const { messages, isLoading, error, sendMessage, clearMessages } = useChat();
  const { speak, stopSpeaking, isSpeaking } = useVoice();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-speak assistant responses
  const lastMsg = messages[messages.length - 1];
  const lastSpokenRef = useRef(null);
  useEffect(() => {
    if (lastMsg && lastMsg.type === 'assistant' && lastMsg.id !== lastSpokenRef.current) {
      // Don't auto-speak, let user click to hear
      lastSpokenRef.current = lastMsg.id;
    }
  }, [lastMsg]);

  const handleSpeak = (text) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speak(text);
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <span>Conversation</span>
        {messages.length > 0 && (
          <button className="btn-clear" onClick={clearMessages} title="Clear conversation">
            Clear
          </button>
        )}
      </div>
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-chat-state">
            <div className="orb">A</div>
            <h2>How can I help you?</h2>
            <p className="text-dimmed">Ask me to explain something, write code, analyze information, or help with your tasks.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              onSpeak={msg.type === 'assistant' ? () => handleSpeak(msg.text) : undefined}
              isSpeaking={isSpeaking}
            />
          ))
        )}
        {isLoading && (
          <div className="chat-message assistant-message loading-indicator">
            <div className="message-label">AEGIS</div>
            <div className="dots">
              <span>.</span><span>.</span><span>.</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <ChatInput onSend={sendMessage} disabled={isLoading} />
    </div>
  );
}
