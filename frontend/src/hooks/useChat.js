import { useState, useCallback, useRef } from 'react';
import { sendChatMessage } from '../api/chat.api';
import { getConversation } from '../api/conversation.api';

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const conversationIdRef = useRef(null);

  const sendMessage = useCallback(async (text) => {
    const userMsg = {
      id: Date.now().toString(),
      type: 'user',
      text,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setError(null);

    try {
      const data = await sendChatMessage(text, conversationIdRef.current);
      // Store conversation_id for subsequent messages
      if (data.conversation_id) {
        conversationIdRef.current = data.conversation_id;
        setConversationId(data.conversation_id);
      }
      const assistantMsg = {
        id: data.message_id || (Date.now() + 1).toString(),
        type: 'assistant',
        text: data.response || data.message || 'Message received',
        timestamp: new Date().toISOString(),
        provider: data.provider
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      setError(err.message);
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        type: 'error',
        text: err.message || 'Failed to send message',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadConversation = useCallback(async (id) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getConversation(id);
      conversationIdRef.current = id;
      setConversationId(id);
      if (data && Array.isArray(data.messages)) {
        const mapped = data.messages.map(m => ({
          id: m.id,
          type: m.role === 'assistant' ? 'assistant' : m.role === 'user' ? 'user' : 'system',
          text: m.content,
          timestamp: m.created_at,
          provider: m.provider,
          model: m.model
        }));
        setMessages(mapped);
      } else {
        setMessages([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load conversation');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const startNewChat = useCallback(() => {
    setMessages([]);
    conversationIdRef.current = null;
    setConversationId(null);
    setError(null);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    conversationIdRef.current = null;
    setConversationId(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    messages,
    isLoading,
    error,
    conversationId,
    sendMessage,
    loadConversation,
    startNewChat,
    clearMessages,
    clearError
  };
}
