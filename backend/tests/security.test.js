const request = require('supertest');

let app;

const database = require('../src/database/connection');
const { run } = require('../src/database/helpers');
const sessionService = require('../src/services/session.service');

function createTestSessionCookie(userId) {
  run(
    `INSERT OR IGNORE INTO users (id, username, email, password_hash, role, status)
     VALUES (?, ?, ?, 'test-only-hash', 'user', 'active')`,
    [userId, userId, `${userId}@security.test`]
  );
  const session = sessionService.createSession(userId);
  return `aegis_session=${session.sessionId}`;
}

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  await database.initialize();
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

describe('CORS & Host Security', () => {
  it('should allow requests from configured origin', async () => {
    const res = await request(app)
      .get('/')
      .set('Origin', 'http://localhost:5173');

    // CORS should allow the request and return header
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('should not reflect unauthorized origin in Access-Control-Allow-Origin', async () => {
    const res = await request(app)
      .get('/')
      .set('Origin', 'http://malicious-site.example.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should reject unexpected Host headers to prevent DNS rebinding', async () => {
    const res = await request(app)
      .get('/')
      .set('x-simulate-invalid-host', 'true')
      .set('Host', 'attacker-controlled-domain.com');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_HOST');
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

describe('Authentication & Access Control', () => {
  const originalApiKey = process.env.AEGIS_API_KEY;

  afterEach(() => {
    process.env.AEGIS_API_KEY = originalApiKey;
  });

  it('should allow access when AEGIS_API_KEY is not set (development mode)', async () => {
    delete process.env.AEGIS_API_KEY;
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
  });

  it('should reject access with 401 when AEGIS_API_KEY is set and no key is provided', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('should reject access with 401 when AEGIS_API_KEY is set and wrong key is provided', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const res = await request(app)
      .get('/api/v1/health')
      .set('Authorization', 'Bearer wrong-key');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should allow access when valid Bearer token is provided', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const res = await request(app)
      .get('/api/v1/health')
      .set('Authorization', 'Bearer super-secret-test-key');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should reject guessed user-token credentials with and without a master key', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const withMasterKey = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', 'Bearer user-token-default-user');
    expect(withMasterKey.status).toBe(401);

    delete process.env.AEGIS_API_KEY;
    const withoutMasterKey = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', 'Bearer user-token-default-user')
      .set('x-test-require-auth', 'true');
    expect(withoutMasterKey.status).toBe(401);
  });

  it('should reject remote requests with 403 when AEGIS_API_KEY is not configured', async () => {
    delete process.env.AEGIS_API_KEY;
    const res = await request(app)
      .get('/api/v1/health')
      .set('X-Simulate-Remote-IP', '192.168.1.50');
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('should ignore client-supplied user_id to prevent identity spoofing', async () => {
    delete process.env.AEGIS_API_KEY;
    const res = await request(app)
      .post('/api/v1/tasks')
      .send({ title: 'Untrusted Client Task', user_id: 'malicious_impersonator' });
    expect(res.status).toBe(200);
    expect(res.body.data.user_id).toBe('default-user');
    expect(res.body.data.user_id).not.toBe('malicious_impersonator');
  });

  it('should prevent cross-user access to tasks (BOLA mitigation)', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const aliceCookie = createTestSessionCookie('alice');
    const bobCookie = createTestSessionCookie('bob');
    
    // User Alice creates a task
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Cookie', aliceCookie)
      .send({ title: 'Alice Private Task', priority: 'high' });
    expect(createRes.status).toBe(200);
    const taskId = createRes.body.data.id;
    expect(createRes.body.data.user_id).toBe('alice');

    // User Bob tries to GET Alice's task
    const bobGet = await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set('Cookie', bobCookie);
    expect(bobGet.status).toBe(404);

    // User Bob tries to UPDATE Alice's task
    const bobPut = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set('Cookie', bobCookie)
      .send({ title: 'Compromised Title' });
    expect(bobPut.status).toBe(404);

    // User Bob tries to DELETE Alice's task
    const bobDelete = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Cookie', bobCookie);
    expect(bobDelete.status).toBe(404);

    // Alice can successfully access her task
    const aliceGet = await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set('Cookie', aliceCookie);
    expect(aliceGet.status).toBe(200);
    expect(aliceGet.body.data.title).toBe('Alice Private Task');
  });

  it('should prevent cross-user access to conversations', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const aliceCookie = createTestSessionCookie('alice');
    const bobCookie = createTestSessionCookie('bob');

    // Alice creates a conversation
    const createRes = await request(app)
      .post('/api/v1/conversations')
      .set('Cookie', aliceCookie)
      .send({ title: 'Alice Confidential Chat' });
    expect(createRes.status).toBe(200);
    const convId = createRes.body.data.id;

    // Bob tries to GET Alice's conversation
    const bobGet = await request(app)
      .get(`/api/v1/conversations/${convId}`)
      .set('Cookie', bobCookie);
    expect(bobGet.status).toBe(404);

    // Bob tries to DELETE Alice's conversation
    const bobDelete = await request(app)
      .delete(`/api/v1/conversations/${convId}`)
      .set('Cookie', bobCookie);
    expect(bobDelete.status).toBe(404);

    // Alice can access her conversation
    const aliceGet = await request(app)
      .get(`/api/v1/conversations/${convId}`)
      .set('Cookie', aliceCookie);
    expect(aliceGet.status).toBe(200);
  });

  it('should prevent cross-user access to memories', async () => {
    process.env.AEGIS_API_KEY = 'super-secret-test-key';
    const aliceCookie = createTestSessionCookie('alice');
    const bobCookie = createTestSessionCookie('bob');

    // Alice creates a memory
    const createRes = await request(app)
      .post('/api/v1/memories')
      .set('Cookie', aliceCookie)
      .send({ content: 'Alice secret API credentials', category: 'keys' });
    expect(createRes.status).toBe(200);
    const memId = createRes.body.data.id;

    // Bob searches memories
    const bobSearch = await request(app)
      .get('/api/v1/memories/search?q=credentials')
      .set('Cookie', bobCookie);
    expect(bobSearch.status).toBe(200);
    expect(bobSearch.body.data.length).toBe(0);

    // Bob tries to GET Alice's memory directly
    const bobGet = await request(app)
      .get(`/api/v1/memories/${memId}`)
      .set('Cookie', bobCookie);
    expect(bobGet.status).toBe(404);

    // Bob tries to DELETE Alice's memory
    const bobDelete = await request(app)
      .delete(`/api/v1/memories/${memId}`)
      .set('Cookie', bobCookie);
    expect(bobDelete.status).toBe(404);
  });

  it('should require confirmation for consequential device-control actions', async () => {
    delete process.env.AEGIS_API_KEY;
    await request(app).post('/api/v1/permissions/device_control/grant');

    // Create a device
    const pairRes = await request(app)
      .post('/api/v1/devices')
      .send({ name: 'Smart Router', type: 'Router', network_identifier: '192.168.1.1' });
    const devId = pairRes.body.data.id;

    // Try restart command without confirmation
    const unconfirmedRes = await request(app)
      .post(`/api/v1/devices/${devId}/command`)
      .send({ command: 'restart' });
    expect(unconfirmedRes.status).toBeGreaterThanOrEqual(400);
    expect(unconfirmedRes.body.error.message).toMatch(/confirmation/i);

    // Try restart with explicit confirmation
    const confirmedRes = await request(app)
      .post(`/api/v1/devices/${devId}/command`)
      .send({ command: 'restart', params: { confirmed: true } });
    expect(confirmedRes.status).toBe(200);
    expect(confirmedRes.body.data.deviceStatus).toBe('rebooting');
  });

  it('should explicitly mark all devices and discoveries as simulated', async () => {
    delete process.env.AEGIS_API_KEY;
    const discoverRes = await request(app).post('/api/v1/devices/discover');
    expect(discoverRes.status).toBe(200);
    for (const dev of discoverRes.body.data) {
      expect(dev.is_simulated).toBe(true);
      expect(dev.hardware_connected).toBe(false);
    }
  });
});
