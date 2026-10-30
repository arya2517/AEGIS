const request = require('supertest');
const database = require('../src/database/connection');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  await database.initialize();
  app = require('../src/app');
});

describe('Authentication & User Management API', () => {
  const testUser = {
    fullName: 'Jane Doe',
    email: 'jane.doe@example.com',
    username: 'janedoe',
    password: 'SecureP@ssword123!',
    confirmPassword: 'SecureP@ssword123!'
  };

  let authCookie = null;
  let createdUserId = null;

  describe('POST /api/v1/auth/register', () => {
    it('should successfully register a new user and set session cookie', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(testUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.user.email).toBe(testUser.email.toLowerCase());
      expect(res.body.data.user.username).toBe(testUser.username.toLowerCase());
      expect(res.body.data.user.displayName).toBe(testUser.fullName);
      expect(res.body.data.user.role).toBe('user');
      expect(res.body.data.user.password_hash).toBeUndefined(); // Never expose hash

      // Verify session cookie header
      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies.some(c => c.includes('aegis_session='))).toBe(true);
      expect(cookies.some(c => c.includes('HttpOnly'))).toBe(true);
      expect(cookies.some(c => c.includes('SameSite=Lax'))).toBe(true);

      createdUserId = res.body.data.user.id;
    });

    it('should reject registration with duplicate email address', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...testUser,
          username: 'differentusername'
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCOUNT_EXISTS');
    });

    it('should reject registration with duplicate username', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...testUser,
          email: 'different.email@example.com'
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCOUNT_EXISTS');
    });

    it('should reject registration with invalid email format', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Test Invalid',
          email: 'not-an-email',
          username: 'validuser1',
          password: 'ValidP@ssword123!'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_EMAIL');
    });

    it('should reject registration with weak password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Weak Password',
          email: 'weak@example.com',
          username: 'weakuser',
          password: '123'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('WEAK_PASSWORD');
    });

    it('should reject mismatched passwords', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Mismatch Test',
          email: 'mismatch@example.com',
          username: 'mismatchuser',
          password: 'ValidP@ssword123!',
          confirmPassword: 'DifferentP@ssword123!'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('PASSWORD_MISMATCH');
    });

    it('should prevent privilege escalation during registration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Escalation Attempt',
          email: 'hacker@example.com',
          username: 'hacker1',
          password: 'SuperH@cker2026!',
          role: 'owner', // Malicious attempt to escalate role
          status: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('user'); // Enforces 'user'
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should authenticate user with valid credentials and return cookie', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: testUser.password,
          rememberMe: true
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email.toLowerCase());
      expect(res.body.data.user.displayName).toBe(testUser.fullName);

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      authCookie = cookies.find(c => c.startsWith('aegis_session='));
      expect(authCookie).toBeDefined();
    });

    it('should support login with username as well as email', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.username,
          password: testUser.password
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe(testUser.username.toLowerCase());
    });

    it('should reject invalid password with generic error', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'WrongPassword999!'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('should reject non-existent user with identical generic error', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'nonexistent@example.com',
          password: 'AnyPassword123!'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('should reject login request with missing credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return current authenticated user details using session cookie', async () => {
      expect(authCookie).not.toBeNull();
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', authCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testUser.email.toLowerCase());
      expect(res.body.data.user.displayName).toBe(testUser.fullName);
      expect(res.body.data.user.role).toBe('user');
      expect(res.body.data.session).toHaveProperty('expiresAt');
    });

    it('should reject unauthenticated request without cookie', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('PUT /api/v1/auth/profile', () => {
    it('should update profile fields and prevent role tampering', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', authCookie)
        .send({
          displayName: 'Jane Updated',
          language: 'es',
          role: 'owner', // Malicious attempt to change role
          user_id: 'forged_user_id'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.displayName).toBe('Jane Updated');
      expect(res.body.data.language).toBe('es');
      expect(res.body.data.role).toBe('user'); // Role must remain 'user'
      expect(res.body.data.id).toBe(createdUserId); // ID cannot change
    });
  });

  describe('PUT /api/v1/auth/password', () => {
    it('should change password when current password is valid', async () => {
      const res = await request(app)
        .put('/api/v1/auth/password')
        .set('Cookie', authCookie)
        .send({
          currentPassword: testUser.password,
          newPassword: 'BrandNewP@ssword2026!',
          confirmPassword: 'BrandNewP@ssword2026!'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify login with new password succeeds
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'BrandNewP@ssword2026!'
        });
      expect(loginRes.status).toBe(200);
    });

    it('should reject password change with invalid current password', async () => {
      const res = await request(app)
        .put('/api/v1/auth/password')
        .set('Cookie', authCookie)
        .send({
          currentPassword: 'WrongOldPassword123!',
          newPassword: 'AnotherP@ssword2026!',
          confirmPassword: 'AnotherP@ssword2026!'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_PASSWORD');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should invalidate session and clear cookie on logout', async () => {
      // First get a fresh login cookie
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'BrandNewP@ssword2026!'
        });
      const sessionCookie = loginRes.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', sessionCookie);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      // Attempting to access /auth/me with logged-out session cookie should fail with 401
      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', sessionCookie);

      expect(meRes.status).toBe(401);
      expect(meRes.body.success).toBe(false);
    });
  });

  describe('CSRF Protection & Origin Validation', () => {
    it('should reject state-changing requests from untrusted origins', async () => {
      // Login to obtain active session
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'BrandNewP@ssword2026!'
        });
      const sessionCookie = loginRes.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      // Attacker website tries to send a PUT request
      const csrfRes = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Origin', 'https://malicious-attacker-site.com')
        .send({ displayName: 'Hacked Name' });

      expect(csrfRes.status).toBe(403);
      expect(csrfRes.body.success).toBe(false);
      expect(csrfRes.body.error.code).toBe('CSRF_BLOCKED');
    });

    it('should allow state-changing requests from legitimate origin', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: testUser.email,
          password: 'BrandNewP@ssword2026!'
        });
      const sessionCookie = loginRes.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      const legitimateRes = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Origin', 'http://localhost:5173')
        .send({ displayName: 'Legitimate Update' });

      expect(legitimateRes.status).toBe(200);
      expect(legitimateRes.body.success).toBe(true);
    });
  });

  describe('Multi-User Resource Isolation (BOLA via Sessions)', () => {
    let aliceCookie = null;
    let bobCookie = null;
    let aliceTaskId = null;
    let aliceMemoryId = null;

    beforeAll(async () => {
      // Register Alice
      const aliceReg = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Alice Smith',
          username: 'alicesmith',
          email: 'alice@example.com',
          password: 'AliceP@ssword2026!',
          confirmPassword: 'AliceP@ssword2026!'
        });
      aliceCookie = aliceReg.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      // Register Bob
      const bobReg = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Bob Jones',
          username: 'bobjones',
          email: 'bob@example.com',
          password: 'BobP@ssword2026!',
          confirmPassword: 'BobP@ssword2026!'
        });
      bobCookie = bobReg.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      // Alice creates a task
      const taskRes = await request(app)
        .post('/api/v1/tasks')
        .set('Cookie', aliceCookie)
        .send({
          title: 'Alice Confidential Strategy',
          description: 'Top secret roadmap for Alice only',
          priority: 'high'
        });
      aliceTaskId = taskRes.body.data.id;

      // Alice creates a memory
      const memRes = await request(app)
        .post('/api/v1/memories')
        .set('Cookie', aliceCookie)
        .send({
          content: 'Alice secret bank PIN is 9988',
          category: 'credentials',
          importance: 5
        });
      aliceMemoryId = memRes.body.data.id;
    });

    it('should allow Alice to access her own task', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${aliceTaskId}`)
        .set('Cookie', aliceCookie);

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe('Alice Confidential Strategy');
    });

    it('should prevent Bob from accessing Alice task (BOLA mitigation)', async () => {
      const res = await request(app)
        .get(`/api/v1/tasks/${aliceTaskId}`)
        .set('Cookie', bobCookie);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should prevent Bob from deleting Alice task', async () => {
      const res = await request(app)
        .delete(`/api/v1/tasks/${aliceTaskId}`)
        .set('Cookie', bobCookie);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not include Alice tasks in Bob task list', async () => {
      const res = await request(app)
        .get('/api/v1/tasks')
        .set('Cookie', bobCookie);

      expect(res.status).toBe(200);
      const bobTasks = res.body.data;
      expect(bobTasks.some(t => t.id === aliceTaskId)).toBe(false);
    });

    it('should prevent Bob from reading Alice confidential memory', async () => {
      const res = await request(app)
        .get(`/api/v1/memories/${aliceMemoryId}`)
        .set('Cookie', bobCookie);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not include Alice memory in Bob memory search', async () => {
      const res = await request(app)
        .get('/api/v1/memories/search?q=PIN')
        .set('Cookie', bobCookie);

      expect(res.status).toBe(200);
      const bobMemories = res.body.data;
      expect(bobMemories.some(m => m.id === aliceMemoryId)).toBe(false);
    });
  });
});
