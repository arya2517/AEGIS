import { apiClient } from './client';

export async function listTasks(status) {
  const url = status ? `/api/v1/tasks?status=${status}` : '/api/v1/tasks';
  const res = await apiClient.get(url);
  return res.data;
}
export async function createTask(title, description, priority) {
  const res = await apiClient.post('/api/v1/tasks', { title, description, priority });
  return res.data;
}
export async function updateTask(id, updates) {
  const res = await apiClient.request(`/api/v1/tasks/${id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  });
  return res.data;
}
export async function deleteTask(id) {
  return apiClient.request(`/api/v1/tasks/${id}`, { method: 'DELETE' });
}
export async function completeTask(id) {
  const res = await apiClient.post(`/api/v1/tasks/${id}/complete`, {});
  return res.data;
}
