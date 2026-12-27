import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useChat } from '../../hooks/useChat';
import { useVoice } from '../../hooks/useVoice';
import { listConversations, deleteConversation } from '../../api/conversation.api';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import HoloOrb from './HoloOrb';

export default function ChatPanel() {
  const {
    messages,
    isLoading,
    error,
    conversationId,
    sendMessage,
    sendAttachment,
    loadConversation,
    startNewChat
  } = useChat();

  const { speak, stopSpeaking, isSpeaking } = useVoice();
  const bottomRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchConversations = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const data = await listConversations();
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      // ignore
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await listConversations();
        if (isMounted) setConversations(Array.isArray(data) ? data : []);
      } catch {
        // ignore
      }
    })();
    return () => { isMounted = false; };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSpeak = (text) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speak(text);
    }
  };

  const handleDeleteConversation = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteConversation(id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (conversationId === id) {
        startNewChat();
      }
    } catch {
      // ignore
    }
  };

  const activeConv = conversations.find(c => c.id === conversationId);

  const promptStarters = [
    { icon: '✦', title: 'Explain a concept', prompt: 'Explain a complex topic in simple terms, with an example.' },
    { icon: '⌘', title: 'Help me write code', prompt: 'Help me write and understand a small piece of code.' },
    { icon: '▤', title: 'Summarize information', prompt: 'Help me turn a long piece of information into a concise summary.' },
    { icon: '◎', title: 'Plan something', prompt: 'Help me make a practical plan for a goal I have.' }
  ];

  return (
    <div className="chat-panel chat-panel-modern">
      <div className="chat-panel-header">
        <div className="chat-panel-heading">
          <span className="chat-panel-title">{activeConv?.title || 'New chat'}</span>
          <span className="chat-panel-subtitle">AEGIS assistant</span>
        </div>
        <div className="chat-panel-header-controls">
          <button
            className="btn-history-toggle"
            onClick={() => setShowHistory(prev => !prev)}
            aria-expanded={showHistory}
            title="Toggle conversation history"
          >
            {showHistory ? 'Hide history' : `History${conversations.length ? ` · ${conversations.length}` : ''}`}
          </button>
          <button
            className="btn-new-chat"
            onClick={() => {
              startNewChat();
              setShowHistory(false);
            }}
            title="Start a new conversation"
          >
            <span aria-hidden="true">＋</span> New chat
          </button>
        </div>
      </div>

      <div className="chat-layout">
        {showHistory && (
          <div className="chat-history-sidebar">
            <div className="chat-history-heading">
              <span>Recent conversations</span>
              <button
                onClick={fetchConversations}
                disabled={historyLoading}
                title="Refresh history"
                aria-label="Refresh conversation history"
              >
                {historyLoading ? '…' : '↻'}
              </button>
            </div>

            {conversations.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: '#6b7280', fontSize: '0.85rem' }}>
                No saved conversations yet.
              </div>
            ) : (
              conversations.map(conv => (
                <div
                  key={conv.id}
                  className={`history-item ${conv.id === conversationId ? 'active' : ''}`}
                  onClick={() => {
                    loadConversation(conv.id);
                    setShowHistory(false);
                  }}
                >
                  <div className="history-info">
                    <div className="history-title">{conv.title || 'Untitled Conversation'}</div>
                    <div className="history-meta">
                      {conv.message_count ? `${conv.message_count} messages • ` : ''}
                      {conv.updated_at ? new Date(conv.updated_at).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                    </div>
                  </div>
                  <button
                    className="btn-history-delete"
                    onClick={(e) => handleDeleteConversation(e, conv.id)}
                    title="Delete conversation"
                  >
                    🗑️
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        <div className="chat-messages" style={{ flex: 1 }}>
          {messages.length === 0 ? (
            <div className="empty-chat-state">
              <HoloOrb />
              <div className="chat-hero-copy">
                <p className="chat-eyebrow">PERSONAL INTELLIGENCE SYSTEM <span>· ONLINE</span></p>
                <h2>How can I help you?</h2>
                <p className="chat-welcome-copy">Your ideas, questions, and tasks start here.</p>
              </div>
              <div className="prompt-starters">
                {promptStarters.map(item => (
                  <button key={item.title} className="prompt-starter" onClick={() => sendMessage(item.prompt)} disabled={isLoading}>
                    <span className="prompt-starter-icon" aria-hidden="true">{item.icon}</span>
                    <span>{item.title}</span>
                    <span className="prompt-starter-arrow" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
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

          {error && (
            <div className="chat-error-banner" style={{ padding: '0.75rem 1rem', margin: '0.5rem 1.5rem', backgroundColor: 'rgba(255, 60, 60, 0.1)', color: '#ff5c5c', borderRadius: '8px', border: '1px solid rgba(255, 60, 60, 0.25)', fontSize: '0.85rem' }}>
              ⚠️ {error}
            </div>
          )}

          {isLoading && (
            <div className="chat-thinking" role="status" aria-live="polite">
              <span className="thinking-indicator" aria-hidden="true"><i /><i /><i /></span>
              AEGIS is thinking
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="chat-composer-area">
        <ChatInput onSend={(text, file) => file ? sendAttachment(text, file) : sendMessage(text)} disabled={isLoading} />
      </div>
    </div>
  );
}
