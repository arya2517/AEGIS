import { apiClient } from './client';

export async function getBackendPermissions() {
  const res = await apiClient.get('/api/v1/permissions');
  return res.data;
}

export async function grantBackendPermission(category) {
  const res = await apiClient.post(`/api/v1/permissions/${category}/grant`, {});
  return res.data;
}

export async function revokeBackendPermission(category) {
  const res = await apiClient.post(`/api/v1/permissions/${category}/revoke`, {});
  return res.data;
}
