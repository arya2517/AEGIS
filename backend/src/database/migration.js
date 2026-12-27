const crypto = require('crypto');
const logger = require('../utils/logger');
const { hashPasswordSync } = require('../utils/password');

/**
 * Database schema migration and initial legacy-data preservation runner.
 * Safely rerunnable and idempotent.
 */
function runMigrations(db) {
  if (!db) return;

  try {
    db.run('BEGIN TRANSACTION');

    // 1. Ensure sessions table exists with cryptographic secret verifier (SEC-05)
    db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        secret_hash TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL,
        last_active_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        user_agent TEXT,
        ip_address TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
    db.run('CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);');
    db.run('CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);');

    // Migration step: ensure secret_hash column exists on legacy sessions table
    try {
      const colCheck = db.prepare("SELECT secret_hash FROM sessions LIMIT 1");
      colCheck.free();
    } catch {
      try {
        db.run('ALTER TABLE sessions ADD COLUMN secret_hash TEXT;');
      } catch {
        // ignore if already added
      }
    }

    // Invalidate any legacy plaintext sessions that lack secret_hash
    try {
      db.run('DELETE FROM sessions WHERE secret_hash IS NULL;');
    } catch {
      // ignore
    }

    // 2. Ensure profiles table exists
    db.run(`
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE,
        display_name TEXT,
        language TEXT DEFAULT 'en',
        timezone TEXT DEFAULT 'UTC',
        preferences TEXT DEFAULT '{}',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    // 3. Check legacy default-user record
    const defaultUserStmt = db.prepare("SELECT id, username, email, password_hash, role FROM users WHERE id = 'default-user'");
    let defaultUser = null;
    if (defaultUserStmt.step()) {
      defaultUser = defaultUserStmt.getAsObject();
    }
    defaultUserStmt.free();

    // Never use a known hardcoded fallback password like 'Admin123!'
    let secureHash = null;
    const configuredAdminPassword = process.env.AEGIS_ADMIN_PASSWORD;

    if (configuredAdminPassword) {
      secureHash = hashPasswordSync(configuredAdminPassword);
    } else if (process.env.NODE_ENV === 'test') {
      secureHash = hashPasswordSync('TestNodeEnvAdminPass2026!');
    } else {
      // Generate a one-time random 32-character hexadecimal passkey
      const generatedPasskey = crypto.randomBytes(16).toString('hex');
      secureHash = hashPasswordSync(generatedPasskey);
      logger.warn('[SECURITY] No AEGIS_ADMIN_PASSWORD configured in .env. Initial owner provisioned with one-time random passkey. Use "node scripts/reset-password.js admin" to set custom passkey.');
    }

    if (!defaultUser) {
      // Provision original owner account
      db.run(
        "INSERT INTO users (id, username, email, password_hash, role, status) VALUES ('default-user', 'admin', 'admin@aegis.local', ?, 'owner', 'active')",
        [secureHash]
      );
      logger.info('Provisioned default owner account (admin@aegis.local)');
    } else if (defaultUser.password_hash === 'local-dev-hash' || defaultUser.password_hash === 'hash') {
      // Upgrade insecure placeholder hash to secure scrypt hash without overwriting already-upgraded hashes
      db.run(
        "UPDATE users SET username = 'admin', email = 'admin@aegis.local', password_hash = ?, role = 'owner', updated_at = CURRENT_TIMESTAMP WHERE id = 'default-user'",
        [secureHash]
      );
      logger.info('Upgraded legacy default-user credentials to scrypt password hash');
    }

    // 4. Ensure profile exists for default-user
    const profileStmt = db.prepare("SELECT id FROM profiles WHERE user_id = 'default-user'");
    let hasProfile = profileStmt.step();
    profileStmt.free();

    if (!hasProfile) {
      db.run(
        "INSERT OR IGNORE INTO profiles (id, user_id, display_name, preferences) VALUES ('profile-default-user', 'default-user', 'AEGIS Owner', '{}')"
      );
    }

    // An explicitly configured Google owner email may claim the local owner role.
    const configuredOwnerEmail = (process.env.AEGIS_OWNER_EMAIL || '').trim().toLowerCase();
    if (configuredOwnerEmail) {
      db.run(
        "UPDATE users SET role = 'owner', updated_at = CURRENT_TIMESTAMP WHERE lower(email) = ? AND status = 'active'",
        [configuredOwnerEmail]
      );
    }

    db.run('COMMIT');
    logger.info('Database migrations executed successfully');
  } catch (err) {
    try {
      db.run('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    logger.error('Failed to run database migrations', { error: err.message });
  }
}

/**
 * Migration helper to reassign legacy default-user resources to an established user account.
 * Transactional and foreign-key compliant.
 */
function transferLegacyUserData(db, targetUserId) {
  if (!db || !targetUserId) throw new Error('Database and targetUserId required');
  try {
    db.run('BEGIN TRANSACTION');

    const now = new Date().toISOString();
    const results = {};
    const transfers = [
      ['tasks', 'UPDATE tasks SET user_id = ?, updated_at = ? WHERE user_id = ?', [targetUserId, now, 'default-user']],
      ['conversations', 'UPDATE conversations SET user_id = ?, updated_at = ? WHERE user_id = ?', [targetUserId, now, 'default-user']],
      ['memories', 'UPDATE memories SET user_id = ?, updated_at = ? WHERE user_id = ?', [targetUserId, now, 'default-user']],
      ['devices', 'UPDATE devices SET user_id = ? WHERE user_id = ?', [targetUserId, 'default-user']],
      ['permissions', 'UPDATE permissions SET user_id = ? WHERE user_id = ?', [targetUserId, 'default-user']],
      ['health_records', 'UPDATE health_records SET user_id = ? WHERE user_id = ?', [targetUserId, 'default-user']],
      ['workflow_events', 'UPDATE workflow_events SET user_id = ? WHERE user_id = ?', [targetUserId, 'default-user']],
      ['audit_logs', 'UPDATE audit_logs SET user_id = ? WHERE user_id = ?', [targetUserId, 'default-user']]
    ];
    for (const [table, sql, params] of transfers) {
      db.run(sql, params);
      results[table] = db.getRowsModified();
    }

    db.run('COMMIT');
    return results;
  } catch (err) {
    try { db.run('ROLLBACK'); } catch {}
    throw err;
  }
}

module.exports = {
  runMigrations,
  transferLegacyUserData
};
