import { useState, useCallback, useRef } from 'react';
import { sendChatMessage } from '../api/chat.api';
import { getConversation } from '../api/conversation.api';
import { analyzeImage, analyzeRarArchive } from '../api/vision.api';

export function useChat() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const conversationIdRef = useRef(null);

  const sendMessage = useCallback(async (text, displayText = text) => {
    const userMsg = {
      id: Date.now().toString(),
      type: 'user',
      text: displayText,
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

  const sendAttachment = useCallback(async (prompt, file) => {
    if (!file) return sendMessage(prompt);
    const name = file.name || 'attachment';
    const displayText = `📎 ${name}${prompt ? `\n${prompt}` : ''}`;

    setIsLoading(true);
    setError(null);
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Files must be 5 MB or smaller.');
      }

      const extension = name.split('.').pop()?.toLowerCase();
      if (extension === 'zip') {
        throw new Error('ZIP archives are not supported yet. Extract the archive, then attach its files or a text file from inside it.');
      }

      if (extension === 'rar') {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read this archive.'));
          reader.readAsDataURL(file);
        });
        const result = await analyzeRarArchive(dataUrl);
        const question = (prompt || 'Analyze the files in this RAR archive and summarize the important information.').slice(0, 1200);
        await sendMessage(`${question}\n\nRAR archive: ${name}\nExtracted text and code files:\n${result.contents.slice(0, 8500)}`, displayText);
        return;
      }

      if (file.type.startsWith('image/') || file.type === 'application/pdf' || extension === 'pdf') {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read this file.'));
          reader.readAsDataURL(file);
        });
        const question = (prompt || 'Analyze this attachment and tell me what is important.').slice(0, 1200);
        const result = await analyzeImage(dataUrl, question);
        await sendMessage(`${question}\n\nAttachment: ${name}\nAnalysis:\n${String(result.response || '').slice(0, 8000)}`, displayText);
        return;
      }

      const textTypes = new Set(['txt', 'md', 'csv', 'json', 'log', 'js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'xml', 'yaml', 'yml']);
      if (!textTypes.has(extension)) {
        throw new Error('This file type is not supported yet. Attach a photo, PDF, or text/code file.');
      }
      const contents = await file.text();
      if (!contents.trim()) throw new Error('This file is empty.');
      const question = (prompt || 'Analyze this file and summarize its key information.').slice(0, 1200);
      await sendMessage(`${question}\n\nAttached file: ${name}\n\n${contents.slice(0, 8500)}`, displayText);
    } catch (err) {
      setError(err.message || 'Could not analyze this file.');
    } finally {
      setIsLoading(false);
    }
  }, [sendMessage]);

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
    sendAttachment,
    loadConversation,
    startNewChat,
    clearMessages,
    clearError
  };
}
