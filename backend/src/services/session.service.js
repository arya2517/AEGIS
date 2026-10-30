const crypto = require('crypto');
const { run, getOne } = require('../database/helpers');

const DEFAULT_SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours absolute
const EXTENDED_SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days absolute
const DEFAULT_IDLE_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutes idle timeout

class SessionService {
  constructor() {
    this.idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS;
    this._clockOffsetMs = 0; // For deterministic testing of timestamps
  }

  setIdleTimeoutMs(ms) {
    this.idleTimeoutMs = ms;
  }

  setClockOffsetMs(offsetMs) {
    this._clockOffsetMs = offsetMs;
  }

  _now() {
    return new Date(Date.now() + this._clockOffsetMs);
  }

  _hashSecret(secret) {
    return crypto.createHash('sha256').update(secret).digest('hex');
  }

  /**
   * Create a new server-side session.
   * Generates a public lookup identifier and an independent 256-bit random secret.
   * Only the SHA-256 hash of the secret is stored in SQLite (SEC-05).
   * Browser cookie receives: `${lookupId}.${secret}`.
   */
  createSession(userId, userAgent = '', ipAddress = '', rememberMe = false) {
    if (!userId) throw new Error('userId is required to create a session');

    const lookupId = crypto.randomBytes(16).toString('hex'); // 32 hex chars public ID
    const secret = crypto.randomBytes(32).toString('hex');   // 64 hex chars secret
    const secretHash = this._hashSecret(secret);

    const now = this._now();
    const durationMs = rememberMe ? EXTENDED_SESSION_DURATION_MS : DEFAULT_SESSION_DURATION_MS;
    const expiresAt = new Date(now.getTime() + durationMs).toISOString();
    const nowIso = now.toISOString();

    run(
      `INSERT INTO sessions (id, user_id, secret_hash, expires_at, created_at, last_active_at, user_agent, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lookupId,
        userId,
        secretHash,
        expiresAt,
        nowIso,
        nowIso,
        userAgent ? userAgent.substring(0, 255) : '',
        ipAddress ? ipAddress.substring(0, 64) : ''
      ]
    );

    const fullToken = `${lookupId}.${secret}`;

    return {
      sessionId: fullToken,
      lookupId,
      userId,
      expiresAt,
      maxAgeMs: durationMs
    };
  }

  /**
   * Retrieve and validate an active session.
   * 1. Requires both lookupId and secret: <lookupId>.<secret>.
   * 2. Constant-time verifies SHA-256(secret) against stored secret_hash (SEC-05).
   * 3. Enforces absolute expiry AND idle timeout (SEC-07).
   * 4. Updates last_active_at on success.
   */
  getSession(cookieToken) {
    if (!cookieToken || typeof cookieToken !== 'string') return null;

    const parts = cookieToken.split('.');
    if (parts.length !== 2) {
      // Lookup ID alone or malformed token NEVER authenticates
      return null;
    }

    const [lookupId, secret] = parts;
    if (!lookupId || !secret || lookupId.length < 16 || secret.length < 32) {
      return null;
    }

    try {
      const session = getOne('SELECT * FROM sessions WHERE id = ?', [lookupId]);
      if (!session || !session.secret_hash) return null;

      // Constant-time verification of secret hash
      const candidateHash = this._hashSecret(secret);
      const candidateBuf = Buffer.from(candidateHash, 'hex');
      const storedBuf = Buffer.from(session.secret_hash, 'hex');

      if (candidateBuf.length !== storedBuf.length || !crypto.timingSafeEqual(candidateBuf, storedBuf)) {
        return null;
      }

      const now = this._now();
      const expiresAt = new Date(session.expires_at);
      const lastActiveAt = new Date(session.last_active_at || session.created_at);

      // Check absolute expiration
      if (expiresAt <= now) {
        this.invalidateSession(lookupId);
        return null;
      }

      // Check idle timeout (SEC-07)
      if (now.getTime() - lastActiveAt.getTime() > this.idleTimeoutMs) {
        this.invalidateSession(lookupId);
        return null;
      }

      // Update activity timestamp
      const nowIso = now.toISOString();
      run('UPDATE sessions SET last_active_at = ? WHERE id = ?', [nowIso, lookupId]);

      return {
        ...session,
        sessionId: cookieToken,
        lookupId: session.id
      };
    } catch {
      return null;
    }
  }

  /**
   * Invalidate a single session by cookie token or lookup ID.
   */
  invalidateSession(cookieTokenOrId) {
    if (!cookieTokenOrId) return false;
    const lookupId = typeof cookieTokenOrId === 'string' && cookieTokenOrId.includes('.')
      ? cookieTokenOrId.split('.')[0]
      : cookieTokenOrId;
    try {
      run('DELETE FROM sessions WHERE id = ?', [lookupId]);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Invalidate all sessions for a user (e.g. password change, security reset).
   */
  invalidateAllUserSessions(userId) {
    if (!userId) return false;
    try {
      run('DELETE FROM sessions WHERE user_id = ?', [userId]);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Purge expired sessions from the database.
   */
  cleanExpiredSessions() {
    try {
      const nowIso = this._now().toISOString();
      run('DELETE FROM sessions WHERE expires_at < ?', [nowIso]);
    } catch {
      // ignore
    }
  }
}

module.exports = new SessionService();
