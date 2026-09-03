import { apiClient } from './client';

export async function sendChatMessage(message, conversationId = null) {
  const body = { message };
  if (conversationId) body.conversation_id = conversationId;
  const response = await apiClient.post('/api/v1/chat', body);
  return response.data;
}
