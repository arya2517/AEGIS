import { apiClient } from './client';

export async function listMemories(category) {
  const url = category ? `/api/v1/memories?category=${category}` : '/api/v1/memories';
  const res = await apiClient.get(url);
  return res.data;
}
export async function addMemory(content, category, importance) {
  const res = await apiClient.post('/api/v1/memories', { content, category, importance });
  return res.data;
}
export async function deleteMemory(id) {
  return apiClient.request(`/api/v1/memories/${id}`, { method: 'DELETE' });
}
export async function clearMemories() {
  return apiClient.request('/api/v1/memories/clear', { method: 'DELETE' });
}
export async function searchMemories(query) {
  const res = await apiClient.get(`/api/v1/memories/search?q=${encodeURIComponent(query)}`);
  return res.data;
}
