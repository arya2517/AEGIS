/**
 * Reset a local AEGIS account password and revoke its active sessions.
 *
 * Usage:
 *   node scripts/reset-password.js <username_or_email>
 *   $env:AEGIS_RESET_PASSWORD = '...'; node scripts/reset-password.js <username_or_email>
 *
 * A generated password is printed once when AEGIS_RESET_PASSWORD is unset.
 */

const path = require('path');
const crypto = require('crypto');
const projectRoot = path.resolve(__dirname, '..');
const backendDirectory = path.join(projectRoot, 'backend');

require(require.resolve('dotenv', { paths: [backendDirectory] })).config({
  path: path.join(backendDirectory, '.env')
});

const { initialize, getDatabase, saveToDisk, close } = require('../backend/src/database/connection');
const { hashPassword, validatePasswordComplexity } = require('../backend/src/utils/password');

const identifier = process.argv[2];

function readSingleRow(database, sql, values) {
  const statement = database.prepare(sql);
  try {
    statement.bind(values);
    return statement.step() ? statement.getAsObject() : null;
  } finally {
    statement.free();
  }
}

async function main() {
  if (!identifier || process.argv.length > 3) {
    throw new Error('Usage: node scripts/reset-password.js <username_or_email>');
  }

  const configuredPath = process.env.DB_PATH;
  const databasePath = configuredPath
    ? (path.isAbsolute(configuredPath) ? configuredPath : path.resolve(projectRoot, configuredPath))
    : path.join(projectRoot, 'database', 'aegis.sqlite');
  process.env.DB_PATH = databasePath;

  const fs = require('fs');
  if (!fs.existsSync(databasePath)) {
    throw new Error(`Database not found at ${databasePath}. Start AEGIS once to initialize it.`);
  }

  const database = await initialize();
  if (!database) throw new Error('AEGIS database could not be initialized.');

  try {
    const user = readSingleRow(
      database,
      'SELECT id, username, email FROM users WHERE username = ? OR email = ?',
      [identifier, identifier]
    );
    if (!user) throw new Error(`User "${identifier}" was not found.`);

    const generated = !process.env.AEGIS_RESET_PASSWORD;
    const newPassword = generated
      ? `Aegis-${crypto.randomBytes(18).toString('hex')}!`
      : process.env.AEGIS_RESET_PASSWORD;
    const validation = validatePasswordComplexity(newPassword);
    if (!validation.valid) throw new Error(`Password does not meet requirements: ${validation.errors.join(', ')}`);

    const newHash = await hashPassword(newPassword);
    const now = new Date().toISOString();
    const activeSessions = readSingleRow(
      database,
      'SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?',
      [user.id]
    );

    database.run('BEGIN TRANSACTION');
    try {
      database.run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [newHash, now, user.id]);
      database.run('DELETE FROM sessions WHERE user_id = ?', [user.id]);
      database.run(
        `INSERT INTO audit_logs (id, user_id, action, module, resource_type, resource_id, result, metadata, created_at)
         VALUES (?, ?, 'cli_password_reset', 'security', 'user', ?, 'success', ?, ?)`,
        [
          crypto.randomUUID(),
          user.id,
          user.id,
          JSON.stringify({ triggered_by: 'cli_terminal', operator: user.username }),
          now
        ]
      );
      database.run('COMMIT');
    } catch (error) {
      database.run('ROLLBACK');
      throw error;
    }
    saveToDisk(databasePath);

    console.log(`Password reset for ${user.username} (${user.email || 'no email'}).`);
    console.log(`Revoked ${activeSessions?.count || 0} active session(s).`);
    if (generated) console.log(`Generated password (shown once): ${newPassword}`);
    else console.log('Password was read from AEGIS_RESET_PASSWORD.');
  } finally {
    close();
  }
}

main().catch((error) => {
  console.error(`Password reset failed: ${error.message}`);
  process.exitCode = 1;
});
