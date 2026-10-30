import { apiClient } from './client';

export async function getHealthSummary() {
  const res = await apiClient.get('/api/v1/health-data/summary');
  return res.data;
}

export async function getHealthRecords(type, limit = 20) {
  const endpoint = type ? `/api/v1/health-data/records?type=${type}&limit=${limit}` : `/api/v1/health-data/records?limit=${limit}`;
  const res = await apiClient.get(endpoint);
  return res.data;
}

export async function addHealthRecord(record) {
  const res = await apiClient.post('/api/v1/health-data/records', record);
  return res.data;
}

export async function syncHealthSource(source) {
  const res = await apiClient.post('/api/v1/health-data/sync', { source });
  return res.data;
}

export async function getHealthInsights() {
  const res = await apiClient.get('/api/v1/health-data/insights');
  return res.data;
}
