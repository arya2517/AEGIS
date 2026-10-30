const request = require('supertest');
const database = require('../src/database/connection');
const sessionService = require('../src/services/session.service');
const permissionService = require('../src/permissions/permission.service');
const { PermissionCategory, PermissionState } = require('../src/permissions/permission.model');
const { getOne, getAll, run } = require('../src/database/helpers');
const { verifyPassword } = require('../src/utils/password');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  await database.initialize();
  app = require('../src/app');
});

afterAll(() => {
  sessionService.setIdleTimeoutMs(60 * 60 * 1000);
  sessionService.setClockOffsetMs(0);
});

describe('Security Remediation & Release Gate Regression Suite (SEC-01 through SEC-13)', () => {

  // ==========================================
  // SEC-01: Hardcoded Default Password Removal
  // ==========================================
  describe('SEC-01: No Hardcoded Default Administrator Password', () => {
    it('should verify default-user does not use known password Admin123!', async () => {
      const user = getOne("SELECT password_hash FROM users WHERE id = 'default-user'");
      expect(user).not.toBeNull();
      // Verify Admin123! does NOT authenticate against default-user
      const isKnownPassword = await verifyPassword('Admin123!', user.password_hash);
      expect(isKnownPassword).toBe(false);
    });

    it('should ensure migration uses Scrypt hashes and never creates insecure plaintext', async () => {
      const users = getAll('SELECT id, password_hash FROM users');
      for (const u of users) {
        expect(u.password_hash).not.toBe('Admin123!');
        expect(u.password_hash).not.toBe('local-dev-hash');
        expect(u.password_hash.startsWith('scrypt$')).toBe(true);
      }
    });
  });

  // ==========================================
  // SEC-02: Permission Isolation Across Users
  // ==========================================
  describe('SEC-02: User Permission Isolation & Default-Deny', () => {
    let userAId = null;
    let userBId = null;

    beforeAll(async () => {
      const regA = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Perm User A',
          username: 'perm_a_' + Date.now(),
          email: `perm_a_${Date.now()}@example.com`,
          password: 'PermUserA@2026!',
          confirmPassword: 'PermUserA@2026!'
        });
      userAId = regA.body.data.user.id;

      const regB = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Perm User B',
          username: 'perm_b_' + Date.now(),
          email: `perm_b_${Date.now()}@example.com`,
          password: 'PermUserB@2026!',
          confirmPassword: 'PermUserB@2026!'
        });
      userBId = regB.body.data.user.id;
    });

    it('should default to DENIED for unconfigured permissions without cross-user leakage', () => {
      const stateA = permissionService.checkPermission(PermissionCategory.MICROPHONE, userAId);
      const stateB = permissionService.checkPermission(PermissionCategory.MICROPHONE, userBId);
      expect(stateA).toBe(PermissionState.DENIED);
      expect(stateB).toBe(PermissionState.DENIED);
    });

    it('granting permission to User A must NOT grant permission to User B', () => {
      const granted = permissionService.grantPermission(PermissionCategory.CAMERA, userAId);
      expect(granted).toBe(true);

      const stateA = permissionService.checkPermission(PermissionCategory.CAMERA, userAId);
      const stateB = permissionService.checkPermission(PermissionCategory.CAMERA, userBId);

      expect(stateA).toBe(PermissionState.GRANTED);
      expect(stateB).toBe(PermissionState.DENIED); // User B must remain DENIED!
    });

    it('revoking User A permission does not alter User B', () => {
      permissionService.grantPermission(PermissionCategory.NOTIFICATIONS, userBId);
      permissionService.revokePermission(PermissionCategory.NOTIFICATIONS, userAId);

      expect(permissionService.checkPermission(PermissionCategory.NOTIFICATIONS, userAId)).toBe(PermissionState.REVOKED);
      expect(permissionService.checkPermission(PermissionCategory.NOTIFICATIONS, userBId)).toBe(PermissionState.GRANTED);
    });
  });

  // ==========================================
  // SEC-03: Global Settings Authorization
  // ==========================================
  describe('SEC-03: Role-Based Authorization on System Settings', () => {
    let regularUserCookie = null;
    let adminCookie = null;

    beforeAll(async () => {
      // Register standard user
      const userReg = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Regular User',
          username: 'reguser_' + Date.now(),
          email: `reg_${Date.now()}@example.com`,
          password: 'RegularUserP@ss2026!',
          confirmPassword: 'RegularUserP@ss2026!'
        });
      regularUserCookie = userReg.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      // Register admin/owner user by upgrading role in test db
      const adminReg = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Admin User',
          username: 'adminuser_' + Date.now(),
          email: `admin_${Date.now()}@example.com`,
          password: 'AdminUserP@ss2026!',
          confirmPassword: 'AdminUserP@ss2026!'
        });
      adminCookie = adminReg.headers['set-cookie'].find(c => c.startsWith('aegis_session='));
      run("UPDATE users SET role = 'admin' WHERE id = ?", [adminReg.body.data.user.id]);
    });

    it('regular user (role: user) receives HTTP 403 when modifying global settings', async () => {
      const res = await request(app)
        .put('/api/v1/settings')
        .set('Cookie', regularUserCookie)
        .send({ privacy_mode: 'paranoid' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('admin user (role: admin) is permitted to update global settings', async () => {
      const res = await request(app)
        .put('/api/v1/settings')
        .set('Cookie', adminCookie)
        .send({ theme: 'dark-cyber' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.theme).toBe('dark-cyber');
    });
  });

  // ==========================================
  // SEC-04: Workflow State Isolation
  // ==========================================
  describe('SEC-04: Workflow User Scoping & Activity Isolation', () => {
    let userA_Cookie = null;
    let userB_Cookie = null;

    beforeAll(async () => {
      const userA = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Workflow Alice',
          username: 'wf_alice_' + Date.now(),
          email: `wf_alice_${Date.now()}@example.com`,
          password: 'AliceP@ss2026!',
          confirmPassword: 'AliceP@ss2026!'
        });
      userA_Cookie = userA.headers['set-cookie'].find(c => c.startsWith('aegis_session='));

      const userB = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Workflow Bob',
          username: 'wf_bob_' + Date.now(),
          email: `wf_bob_${Date.now()}@example.com`,
          password: 'BobP@ssword2026!',
          confirmPassword: 'BobP@ssword2026!'
        });
      userB_Cookie = userB.headers['set-cookie'].find(c => c.startsWith('aegis_session='));
    });

    it('should not leak User A workflow events to User B', async () => {
      // User A logs a confidential workflow event
      await request(app)
        .post('/api/v1/workflow/events')
        .set('Cookie', userA_Cookie)
        .send({
          application: 'Confidential Internal App',
          event_type: 'focus',
          metadata: { project: 'SecretProject' }
        });

      // User B checks workflow events
      const bobEvents = await request(app)
        .get('/api/v1/workflow/events')
        .set('Cookie', userB_Cookie);

      expect(bobEvents.status).toBe(200);
      const eventsList = Array.isArray(bobEvents.body.data)
        ? bobEvents.body.data
        : bobEvents.body.data.events || [];

      const confidentialEvents = eventsList.filter(
        e => e.application === 'Confidential Internal App'
      );
      expect(confidentialEvents.length).toBe(0);
    });
  });

  // ==========================================
  // SEC-05: Session Storage Verifier (Hashed Secret)
  // ==========================================
  describe('SEC-05: Session Storage with Cryptographic Verifier', () => {
    it('creates session formatted as lookupId.secret and stores secret_hash in DB', () => {
      const sess = sessionService.createSession('default-user');
      expect(sess.sessionId).toContain('.');

      const [lookupId, secret] = sess.sessionId.split('.');
      expect(lookupId.length).toBe(32);
      expect(secret.length).toBe(64);

      // Verify database record
      const dbRow = getOne('SELECT id, secret_hash FROM sessions WHERE id = ?', [lookupId]);
      expect(dbRow).not.toBeNull();
      expect(dbRow.id).toBe(lookupId);
      // SQLite stores the SHA-256 hash, NOT the raw secret!
      expect(dbRow.secret_hash).not.toBe(secret);
      expect(dbRow.secret_hash.length).toBe(64);
    });

    it('lookupId alone cannot authenticate without correct secret verifier', () => {
      const sess = sessionService.createSession('default-user');
      const [lookupId] = sess.sessionId.split('.');

      // Attempting to authenticate with lookupId alone must fail
      const resultLookupOnly = sessionService.getSession(lookupId);
      expect(resultLookupOnly).toBeNull();

      // Attempting with wrong secret must fail
      const resultWrongSecret = sessionService.getSession(`${lookupId}.0000000000000000000000000000000000000000000000000000000000000000`);
      expect(resultWrongSecret).toBeNull();

      // Correct full token succeeds
      const resultValid = sessionService.getSession(sess.sessionId);
      expect(resultValid).not.toBeNull();
      expect(resultValid.user_id).toBe('default-user');
    });
  });

  // ==========================================
  // SEC-06: Strict CSRF Protection
  // ==========================================
  describe('SEC-06: CSRF Origin & Referer Verification', () => {
    let sessionCookie = null;

    beforeAll(async () => {
      const reg = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'CSRF Tester',
          username: 'csrf_tester_' + Date.now(),
          email: `csrf_${Date.now()}@example.com`,
          password: 'CsrfP@ssword2026!',
          confirmPassword: 'CsrfP@ssword2026!'
        });
      sessionCookie = reg.headers['set-cookie'].find(c => c.startsWith('aegis_session='));
    });

    it('rejects untrusted Origin with HTTP 403 CSRF_BLOCKED', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Origin', 'https://evil-hacker.com')
        .send({ displayName: 'Compromised' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_BLOCKED');
    });

    it('rejects untrusted Referer with HTTP 403 CSRF_BLOCKED', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Referer', 'https://phishing-site.org/fake-form')
        .send({ displayName: 'Compromised' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_BLOCKED');
    });

    it('rejects malformed Referer with HTTP 403 CSRF_BLOCKED', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Referer', '::not-a-valid-url::')
        .send({ displayName: 'Compromised' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_BLOCKED');
    });

    it('rejects missing Origin and Referer when x-test-require-csrf is set', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('x-test-require-csrf', 'true')
        .send({ displayName: 'Compromised' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_BLOCKED');
    });

    it('accepts legitimate trusted Origin', async () => {
      const res = await request(app)
        .put('/api/v1/auth/profile')
        .set('Cookie', sessionCookie)
        .set('Origin', 'http://localhost:5173')
        .send({ displayName: 'Legitimate Safe Name' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ==========================================
  // SEC-07: Server-Enforced Idle Expiry
  // ==========================================
  describe('SEC-07: Server-Enforced Idle Session Expiry', () => {
    it('expires and purges inactive sessions after idle timeout', async () => {
      // Configure 1000ms idle timeout for deterministic test
      sessionService.setIdleTimeoutMs(1000);
      sessionService.setClockOffsetMs(0);

      const sess = sessionService.createSession('default-user');
      const validImmediately = sessionService.getSession(sess.sessionId);
      expect(validImmediately).not.toBeNull();

      // Advance clock by 1500ms past idle timeout
      sessionService.setClockOffsetMs(1500);

      // Session must now be rejected and purged
      const expiredSession = sessionService.getSession(sess.sessionId);
      expect(expiredSession).toBeNull();

      // Verify row was deleted from database
      const [lookupId] = sess.sessionId.split('.');
      const dbRow = getOne('SELECT id FROM sessions WHERE id = ?', [lookupId]);
      expect(dbRow).toBeNull();

      // Reset test overrides
      sessionService.setIdleTimeoutMs(60 * 60 * 1000);
      sessionService.setClockOffsetMs(0);
    });
  });

  // ==========================================
  // SEC-09: Credential-Free Audit Logs
  // ==========================================
  describe('SEC-09: Zero Credential Exposure in Audit Logs', () => {
    it('failed login attempt does not record attempted password in audit logs', async () => {
      const candidatePassword = 'MistypedSecretPasskey999!';
      await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'nonexistent_user_' + Date.now(),
          password: candidatePassword
        });

      // Query latest audit log
      const log = getOne("SELECT metadata FROM audit_logs WHERE action = 'user_login_failed' ORDER BY created_at DESC LIMIT 1");
      expect(log).not.toBeNull();
      expect(log.metadata).not.toContain(candidatePassword);
      // Ensure raw identifier is not logged as password
      expect(log.metadata).not.toContain('identifier');
    });
  });

  // ==========================================
  // SEC-11: Sensitive API Response Cache Controls
  // ==========================================
  describe('SEC-11: Sensitive API Response Cache Controls', () => {
    it('enforces Cache-Control: no-store on sensitive authenticated endpoints', async () => {
      const res = await request(app).get('/api/v1/settings');
      expect(res.headers['cache-control']).toBeDefined();
      expect(res.headers['cache-control']).toContain('no-store');
      expect(res.headers['pragma']).toBe('no-cache');
    });

    it('enforces Cache-Control: no-store on auth routes', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.headers['cache-control']).toBeDefined();
      expect(res.headers['cache-control']).toContain('no-store');
      expect(res.headers['pragma']).toBe('no-cache');
    });
  });

  // ==========================================
  // SEC-12: Concurrent Duplicate Registration Handling
  // ==========================================
  describe('SEC-12: Duplicate Registration Database Constraint Protection', () => {
    it('returns HTTP 409 ACCOUNT_EXISTS on duplicate registration without 500 error', async () => {
      const duplicateData = {
        fullName: 'Duplicate Tester',
        username: 'dupuser_' + Date.now(),
        email: `dup_${Date.now()}@example.com`,
        password: 'ValidDupPassword123!',
        confirmPassword: 'ValidDupPassword123!'
      };

      // First registration succeeds
      const firstRes = await request(app)
        .post('/api/v1/auth/register')
        .send(duplicateData);
      expect(firstRes.status).toBe(201);

      // Concurrent / identical registration returns 409
      const secondRes = await request(app)
        .post('/api/v1/auth/register')
        .send(duplicateData);
      expect(secondRes.status).toBe(409);
      expect(secondRes.body.success).toBe(false);
      expect(secondRes.body.error.code).toBe('ACCOUNT_EXISTS');
    });
  });
});
