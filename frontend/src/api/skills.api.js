import { apiClient } from './client';

export async function listSkills() {
  const res = await apiClient.get('/api/v1/skills');
  return res.data;
}
export async function executeSkill(name, params = {}) {
  const res = await apiClient.post('/api/v1/skills/execute', { name, params });
  return res.data;
}
