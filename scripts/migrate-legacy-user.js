/**
 * AEGIS Legacy Data Migration Utility
 * Usage: node scripts/migrate-legacy-user.js <target_user_id_or_username>
 * 
 * Safely transfers all legacy `default-user` assets (tasks, memories,
 * conversations, devices, permissions, health, workflow, logs)
 * to an authenticated user account while preserving referential integrity.
 */

const path = require('path');
const Database = require('better-sqlite3');
const { transferLegacyUserData } = require('../backend/src/database/migration');

const targetIdentifier = process.argv[2];

if (!targetIdentifier) {
  console.error('\nUsage: node scripts/migrate-legacy-user.js <target_user_id_or_username>\n');
  process.exit(1);
}

const dbPath = process.env.DB_PATH
  ? path.resolve(__dirname, '..', process.env.DB_PATH)
  : path.resolve(__dirname, '..', 'database', 'aegis.sqlite');

console.log(`\n[AEGIS MIGRATION] Connecting to database: ${dbPath}`);
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

try {
  // Resolve target user
  const user = db.prepare(
    'SELECT id, username, email, role FROM users WHERE id = ? OR username = ?'
  ).get(targetIdentifier, targetIdentifier);

  if (!user) {
    console.error(`[-] Error: Target user "${targetIdentifier}" not found in database.`);
    process.exit(1);
  }

  console.log(`[+] Target user located: ${user.username} (ID: ${user.id}, Role: ${user.role})`);

  const results = transferLegacyUserData(db, user.id);

  console.log('\n[+] Migration completed successfully! Transferred records:');
  console.log(`    - Tasks:             ${results.tasks}`);
  console.log(`    - Memories:          ${results.memories}`);
  console.log(`    - Conversations:     ${results.conversations}`);
  console.log(`    - Devices:           ${results.devices}`);
  console.log(`    - Permissions:       ${results.permissions}`);
  console.log(`    - Health Records:    ${results.health_records}`);
  console.log(`    - Workflow Events:   ${results.workflow_events}`);
  console.log(`    - Audit Logs:        ${results.audit_logs}`);
  console.log(`\n[✔] All legacy data successfully associated with user "${user.username}".\n`);
} catch (err) {
  console.error('[-] Migration failed:', err.message);
  process.exit(1);
} finally {
  db.close();
}
