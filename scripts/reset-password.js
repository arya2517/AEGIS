/**
 * AEGIS Local Terminal Passkey Reset Utility
 * Usage: node scripts/reset-password.js <username_or_email> [new_password]
 * 
 * Safely resets an operator's passkey using Scrypt hashing directly
 * against the local SQLite database.
 */

const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const { hashPassword, validatePasswordComplexity } = require('../backend/src/utils/password');

const identifier = process.argv[2];
let newPassword = process.argv[3];

if (!identifier) {
  console.error('\nUsage: node scripts/reset-password.js <username_or_email> [new_password]\n');
  process.exit(1);
}

const dbPath = process.env.DB_PATH
  ? path.resolve(__dirname, '..', process.env.DB_PATH)
  : path.resolve(__dirname, '..', 'database', 'aegis.sqlite');

console.log(`\n[AEGIS SECURITY] Connecting to database: ${dbPath}`);
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

async function main() {
  try {
    const user = db.prepare(
      'SELECT id, username, email FROM users WHERE username = ? OR email = ?'
    ).get(identifier, identifier);

    if (!user) {
      console.error(`[-] Error: User "${identifier}" not found in database.`);
      process.exit(1);
    }

    if (!newPassword) {
      // Generate a secure random password if none provided
      newPassword = `Aegis-${crypto.randomBytes(6).toString('hex')}!`;
      console.log(`[i] No password provided. Generated secure passkey.`);
    } else {
      const validation = validatePasswordComplexity(newPassword);
      if (!validation.valid && !validation.isValid) {
        console.error(`[-] Password complexity error: ${validation.errors.join(', ')}`);
        process.exit(1);
      }
    }

    const newHash = await hashPassword(newPassword);

    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newHash, user.id);

    // Invalidate all existing sessions for this user for security
    const result = db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);

    // SEC-13: Record security audit event for CLI password reset
    try {
      const auditId = crypto.randomUUID();
      const nowIso = new Date().toISOString();
      db.prepare(`
        INSERT INTO audit_logs (id, user_id, action, module, resource_type, resource_id, result, metadata, created_at)
        VALUES (?, ?, 'cli_password_reset', 'security', 'user', ?, 'success', ?, ?)
      `).run(
        auditId,
        user.id,
        user.id,
        JSON.stringify({ triggered_by: 'cli_terminal', operator: user.username }),
        nowIso
      );
    } catch {
      // ignore if audit table schema differs
    }

    console.log(`\n[✔] Successfully reset passkey for operator: ${user.username} (${user.email})`);
    console.log(`    Revoked ${result.changes} active session(s).`);
    console.log(`    New Passkey: ${newPassword}\n`);
  } catch (err) {
    console.error('[-] Reset failed:', err.message);
    process.exit(1);
  } finally {
    db.close();
  }
}

main();
