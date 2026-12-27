const request = require('supertest');
const database = require('../src/database/connection');
const { validateEnvironment, getSanitizedConfigSummary } = require('../src/utils/envValidator');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  await database.initialize();
  app = require('../src/app');
});

describe('Private Production Serving & Environment Hardening', () => {

  describe('Static Frontend & SPA Fallback Serving', () => {
    it('serves JSON when API client requests GET /', async () => {
      const res = await request(app)
        .get('/')
        .set('Accept', 'application/json');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('AEGIS');
    });

    it('serves HTML index when browser requests GET / with Accept: text/html', async () => {
      const res = await request(app)
        .get('/')
        .set('Accept', 'text/html,application/xhtml+xml');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('<div id="root">');
    });

    it('serves SPA fallback HTML for client-side route GET /chat on browser refresh', async () => {
      const res = await request(app)
        .get('/chat')
        .set('Accept', 'text/html,application/xhtml+xml');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('<div id="root">');
    });

    it('serves SPA fallback HTML for client-side route GET /settings on browser refresh', async () => {
      const res = await request(app)
        .get('/settings')
        .set('Accept', 'text/html,application/xhtml+xml');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.text).toContain('<div id="root">');
    });

    it.each(['/chat', '/voice', '/vision', '/tasks', '/account', '/login', '/register'])(
      'serves the SPA entry document for direct navigation to %s',
      async route => {
        const res = await request(app)
          .get(route)
          .set('Accept', 'text/html,application/xhtml+xml');

        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toContain('text/html');
        expect(res.text).toContain('<div id="root">');
      }
    );

    it('returns 404 JSON for unknown API routes under /api/v1', async () => {
      const res = await request(app)
        .get('/api/v1/unknown-endpoint-404')
        .set('Accept', 'application/json');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('Startup Environment Variable Validation', () => {
    const originalEnv = { ...process.env };

    afterEach(() => {
      process.env = { ...originalEnv };
    });

    it('validates a correct environment successfully', () => {
      process.env.PORT = '3000';
      process.env.NODE_ENV = 'production';
      process.env.AI_PROVIDER = 'mock';
      const result = validateEnvironment({ exitOnError: false });
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('flags invalid PORT value', () => {
      process.env.PORT = '99999';
      const result = validateEnvironment({ exitOnError: false });
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('PORT'))).toBe(true);
    });

    it('flags invalid AI_PROVIDER value', () => {
      process.env.AI_PROVIDER = 'unsupported_llm_engine';
      const result = validateEnvironment({ exitOnError: false });
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.includes('AI_PROVIDER'))).toBe(true);
    });

    it('provides sanitized config summary without leaking credentials', () => {
      process.env.GEMINI_API_KEY = 'secret-test-key-should-never-be-printed';
      process.env.AEGIS_ADMIN_PASSWORD = 'secret-admin-passkey-should-never-be-printed';
      const summary = getSanitizedConfigSummary();
      expect(summary.geminiKeyConfigured).toBe(true);
      expect(summary.adminPasswordConfigured).toBe(true);
      const serialized = JSON.stringify(summary);
      expect(serialized).not.toContain('secret-test-key');
      expect(serialized).not.toContain('secret-admin-passkey');
    });
  });
});
