import { apiClient } from './client';

export async function checkHealth() {
  const res = await apiClient.get('/api/v1/health');
  return res.data;
}

export async function getSystemStatus() {
  const res = await apiClient.get('/api/v1/system/status');
  return res.data;
}
