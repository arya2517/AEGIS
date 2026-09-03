const request = require('supertest');

// We need to require app after setting env vars
let app;

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error'; // Suppress logs during tests
  app = require('../src/app');
});

describe('GET /', () => {
  it('should return AEGIS info', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('AEGIS');
    expect(res.body.data.status).toBe('online');
  });
});

describe('GET /api/v1/health', () => {
  it('should return healthy status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('healthy');
    expect(res.body.data.service).toBe('AEGIS Backend');
    expect(res.body.data).toHaveProperty('uptime');
    expect(res.body.data).toHaveProperty('timestamp');
  });
});

describe('GET /api/v1/system/status', () => {
  it('should return system status with subsystem statuses', async () => {
    const res = await request(app).get('/api/v1/system/status');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('backend');
    expect(res.body.data).toHaveProperty('ai');
    expect(res.body.data).toHaveProperty('database');
  });
});

describe('Response format', () => {
  it('should include request_id in all responses', async () => {
    const res = await request(app).get('/');
    expect(res.body).toHaveProperty('request_id');
    expect(typeof res.body.request_id).toBe('string');
    expect(res.body.request_id.length).toBeGreaterThan(0);
  });

  it('should include X-Request-Id header', async () => {
    const res = await request(app).get('/');
    expect(res.headers).toHaveProperty('x-request-id');
  });
});
