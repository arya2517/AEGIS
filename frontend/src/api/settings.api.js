import { apiClient } from './client';

export async function getSettings() {
  const res = await apiClient.get('/api/v1/settings');
  return res.data;
}

export async function updateSettings(settings) {
  const res = await apiClient.put('/api/v1/settings', settings);
  return res.data;
}
