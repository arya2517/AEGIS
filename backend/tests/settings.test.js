const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Settings API', () => {
  it('GET /api/v1/settings should return current system settings', async () => {
    const res = await request(app).get('/api/v1/settings');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('ai_provider');
  });

  it('PUT /api/v1/settings should update system settings', async () => {
    const res = await request(app)
      .put('/api/v1/settings')
      .send({ theme: 'midnight', privacy_mode: 'strict' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.theme).toBe('midnight');
    expect(res.body.data.privacy_mode).toBe('strict');
  });
});
