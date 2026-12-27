const request = require('supertest');

jest.mock('../src/services/user.service', () => ({
  findOrCreateGoogleUser: jest.fn()
}));

const userService = require('../src/services/user.service');
const app = require('../src/app');

const environmentKeys = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'CORS_ORIGIN'];
const originalEnvironment = Object.fromEntries(environmentKeys.map(key => [key, process.env[key]]));
let originalFetch;

function stateCookieFrom(response) {
  return response.headers['set-cookie']?.find(cookie => cookie.startsWith('aegis_google_oauth_state='))?.split(';')[0];
}

function stateFrom(cookie) {
  return decodeURIComponent(cookie.slice('aegis_google_oauth_state='.length));
}

describe('Google OAuth routes', () => {
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
    process.env.GOOGLE_REDIRECT_URI = 'http://localhost:3000/api/v1/auth/google/callback';
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    originalFetch = global.fetch;
    userService.findOrCreateGoogleUser.mockReset();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  afterAll(() => {
    for (const key of environmentKeys) {
      if (originalEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnvironment[key];
    }
  });

  it('shows a useful not-configured redirect when OAuth credentials are absent', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;

    const response = await request(app).get('/api/v1/auth/google');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?google_error=not_configured');
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('starts login with a random state cookie and the configured callback URI', async () => {
    const response = await request(app).get('/api/v1/auth/google');
    const stateCookie = stateCookieFrom(response);

    expect(response.status).toBe(302);
    expect(response.headers.location).toContain('https://accounts.google.com/o/oauth2/v2/auth?');
    expect(response.headers.location).toContain(encodeURIComponent(process.env.GOOGLE_REDIRECT_URI));
    expect(stateCookie).toBeDefined();
    expect(response.headers.location).toContain(`state=${stateFrom(stateCookie)}`);
  });

  it('rejects callbacks with mismatched state without contacting Google', async () => {
    global.fetch = jest.fn();
    const response = await request(app)
      .get('/api/v1/auth/google/callback?code=test-code&state=wrong-state')
      .set('Cookie', 'aegis_google_oauth_state=expected-state');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?google_error=state_mismatch');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('redirects when the Google token exchange fails', async () => {
    const startResponse = await request(app).get('/api/v1/auth/google');
    const cookie = stateCookieFrom(startResponse);
    global.fetch = jest.fn().mockResolvedValue({ ok: false });

    const response = await request(app)
      .get(`/api/v1/auth/google/callback?code=test-code&state=${stateFrom(cookie)}`)
      .set('Cookie', cookie);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?google_error=failed');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects an unverified Google email without creating a local account', async () => {
    const startResponse = await request(app).get('/api/v1/auth/google');
    const cookie = stateCookieFrom(startResponse);
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'mock-access-token' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ email: 'user@example.com', name: 'User', email_verified: false }) });

    const response = await request(app)
      .get(`/api/v1/auth/google/callback?code=test-code&state=${stateFrom(cookie)}`)
      .set('Cookie', cookie);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?google_error=failed');
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(userService.findOrCreateGoogleUser).not.toHaveBeenCalled();
  });

  it('handles user cancellation without making a token request', async () => {
    global.fetch = jest.fn();

    const response = await request(app).get('/api/v1/auth/google/callback?error=access_denied');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('http://localhost:5173/login?google_error=cancelled');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
