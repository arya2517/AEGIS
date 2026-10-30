import { apiClient } from './client';

export async function getDevices() {
  const res = await apiClient.get('/api/v1/devices');
  return res.data;
}

export async function discoverDevices() {
  const res = await apiClient.post('/api/v1/devices/discover', {});
  return res.data;
}

export async function pairDevice(deviceData) {
  const res = await apiClient.post('/api/v1/devices', deviceData);
  return res.data;
}

export async function unpairDevice(deviceId) {
  const res = await apiClient.del(`/api/v1/devices/${deviceId}`);
  return res.data;
}

export async function sendDeviceCommand(deviceId, command, params = {}) {
  const res = await apiClient.post(`/api/v1/devices/${deviceId}/command`, { command, params });
  return res.data;
}
