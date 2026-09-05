import { apiClient } from './client';

export async function listAuditLogs(limit = 50) {
  const res = await apiClient.get(`/api/v1/audit?limit=${limit}`);
  return res.data;
}
export async function getAuditStats() {
  const res = await apiClient.get('/api/v1/audit/stats');
  return res.data;
}
