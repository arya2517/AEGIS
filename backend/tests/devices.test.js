const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Devices API', () => {
  let createdDeviceId = null;

  it('GET /api/v1/devices should return device list', async () => {
    const res = await request(app).get('/api/v1/devices');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('POST /api/v1/devices/discover should scan and return discoverable devices', async () => {
    const res = await request(app).post('/api/v1/devices/discover');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('POST /api/v1/devices should pair a new device', async () => {
    const res = await request(app)
      .post('/api/v1/devices')
      .send({
        name: 'Test Smart Plug',
        type: 'Smart Plug',
        manufacturer: 'TestBrand',
        network_identifier: '192.168.1.99'
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.name).toBe('Test Smart Plug');
    createdDeviceId = res.body.data.id;
  });

  it('POST /api/v1/devices/:id/command should execute command on device', async () => {
    expect(createdDeviceId).not.toBeNull();
    // Grant device control permission
    await request(app).post('/api/v1/permissions/device_control/grant');
    const res = await request(app)
      .post(`/api/v1/devices/${createdDeviceId}/command`)
      .send({ command: 'toggle' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.command).toBe('toggle');
  });

  it('POST /api/v1/devices/:id/command should reject with 403 when permission is revoked', async () => {
    expect(createdDeviceId).not.toBeNull();
    // Revoke device control permission
    await request(app).post('/api/v1/permissions/device_control/revoke');
    const res = await request(app)
      .post(`/api/v1/devices/${createdDeviceId}/command`)
      .send({ command: 'toggle' });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(res.body.error.message).toMatch(/permission/i);

    // Verify re-granting permission restores command execution
    await request(app).post('/api/v1/permissions/device_control/grant');
    const grantedRes = await request(app)
      .post(`/api/v1/devices/${createdDeviceId}/command`)
      .send({ command: 'toggle' });
    expect(grantedRes.status).toBe(200);
    expect(grantedRes.body.success).toBe(true);
  });

  it('DELETE /api/v1/devices/:id should unpair device', async () => {
    expect(createdDeviceId).not.toBeNull();
    const res = await request(app).delete(`/api/v1/devices/${createdDeviceId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
