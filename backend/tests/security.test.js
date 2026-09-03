const request = require('supertest');

let app;

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Security Headers', () => {
  it('should include security headers from helmet', async () => {
    const res = await request(app).get('/');

    // Helmet sets various security headers
    expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
    expect(res.headers).toHaveProperty('x-frame-options');
  });

  it('should include X-Request-Id header', async () => {
    const res = await request(app).get('/');
    expect(res.headers).toHaveProperty('x-request-id');
    expect(res.headers['x-request-id'].length).toBeGreaterThan(0);
  });
});

describe('CORS', () => {
  it('should allow requests from configured origin', async () => {
    const res = await request(app)
      .get('/')
      .set('Origin', 'http://localhost:5173');

    // CORS should not block the request
    expect(res.status).toBe(200);
  });
});

describe('Error Handling', () => {
  it('should return standard error format for 404', async () => {
    const res = await request(app)
      .get('/api/v1/nonexistent')
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toHaveProperty('code');
    expect(res.body.error).toHaveProperty('message');
  });

  it('should not expose stack traces in production mode', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    const res = await request(app)
      .get('/api/v1/nonexistent');

    expect(res.body).not.toHaveProperty('stack');
    expect(res.body.error).not.toHaveProperty('stack');

    process.env.NODE_ENV = originalEnv;
  });

  it('should return JSON for invalid JSON body', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .set('Content-Type', 'application/json')
      .send('{ invalid json }');

    // Express should return a 400 for malformed JSON
    expect(res.status).toBe(400);
  });
});

describe('Input Validation', () => {
  it('should reject messages that are not strings', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: { nested: 'object' } });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject messages that are arrays', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: ['array', 'message'] });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe('Rate Limiting', () => {
  it('should not immediately rate limit normal requests', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    // Rate limit headers may or may not be present depending on implementation
  });
});
