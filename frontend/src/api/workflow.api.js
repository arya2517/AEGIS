import { apiClient } from './client';

export async function getWorkflowStatus() {
  const res = await apiClient.get('/api/v1/workflow/status');
  return res.data;
}

export async function toggleWorkflowTracking(enabled) {
  const res = await apiClient.post('/api/v1/workflow/toggle', { enabled });
  return res.data;
}

export async function getWorkflowEvents(limit = 20) {
  const res = await apiClient.get(`/api/v1/workflow/events?limit=${limit}`);
  return res.data;
}

export async function logWorkflowEvent(eventData) {
  const res = await apiClient.post('/api/v1/workflow/events', eventData);
  return res.data;
}

export async function getWorkflowSummary() {
  const res = await apiClient.get('/api/v1/workflow/summary');
  return res.data;
}

export async function getWorkflowRecommendations() {
  const res = await apiClient.get('/api/v1/workflow/recommendations');
  return res.data;
}
