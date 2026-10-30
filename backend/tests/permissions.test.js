const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Permissions API', () => {
  it('GET /api/v1/permissions should return all permission states', async () => {
    const res = await request(app).get('/api/v1/permissions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('device_control');
  });

  it('POST /api/v1/permissions/:category/grant should grant a permission', async () => {
    const res = await request(app).post('/api/v1/permissions/device_control/grant').send({});
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.state).toBe('GRANTED');
  });

  it('POST /api/v1/permissions/:category/revoke should revoke a permission', async () => {
    const res = await request(app).post('/api/v1/permissions/device_control/revoke').send({});
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.state).toBe('REVOKED');
  });
});
