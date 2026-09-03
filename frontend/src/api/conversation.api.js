import { apiClient } from './client';

export async function listConversations() {
  const res = await apiClient.get('/api/v1/conversations');
  return res.data;
}
export async function getConversation(id) {
  const res = await apiClient.get(`/api/v1/conversations/${id}`);
  return res.data;
}
export async function createConversation(title) {
  const res = await apiClient.post('/api/v1/conversations', { title });
  return res.data;
}
export async function deleteConversation(id) {
  return apiClient.request(`/api/v1/conversations/${id}`, { method: 'DELETE' });
}
