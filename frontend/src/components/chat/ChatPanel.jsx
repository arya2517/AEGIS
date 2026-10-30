import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useChat } from '../../hooks/useChat';
import { useVoice } from '../../hooks/useVoice';
import { listConversations, deleteConversation } from '../../api/conversation.api';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';

export default function ChatPanel() {
  const {
    messages,
    isLoading,
    error,
    conversationId,
    sendMessage,
    loadConversation,
    startNewChat,
    clearMessages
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

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <div className="chat-panel-header-controls">
          <button
            className="btn-history-toggle"
            onClick={() => setShowHistory(prev => !prev)}
            title="Toggle conversation history"
          >
            {showHistory ? '✕ Close History' : `📜 History (${conversations.length})`}
          </button>

          <button
            className="btn-new-chat"
            onClick={() => {
              startNewChat();
              setShowHistory(false);
            }}
            title="Start a new conversation thread"
          >
            ➕ New Chat
          </button>

          <span style={{ fontSize: '0.85rem', color: '#9ca3af', marginLeft: '0.5rem' }}>
            {activeConv?.title ? `Thread: ${activeConv.title}` : 'Active Conversation'}
          </span>
        </div>

        {messages.length > 0 && (
          <button className="btn-clear" onClick={clearMessages} title="Clear conversation view">
            Clear View
          </button>
        )}
      </div>

      <div className="chat-layout">
        {showHistory && (
          <div className="chat-history-sidebar">
            <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e5e7eb' }}>Conversations</span>
              <button
                onClick={fetchConversations}
                disabled={historyLoading}
                style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '0.8rem' }}
                title="Refresh history"
              >
                🔄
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

          {error && (
            <div className="chat-error-banner" style={{ padding: '0.75rem 1rem', margin: '0.5rem 1.5rem', backgroundColor: 'rgba(255, 60, 60, 0.1)', color: '#ff5c5c', borderRadius: '8px', border: '1px solid rgba(255, 60, 60, 0.25)', fontSize: '0.85rem' }}>
              ⚠️ {error}
            </div>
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
      </div>

      <ChatInput onSend={sendMessage} disabled={isLoading} />
    </div>
  );
}
