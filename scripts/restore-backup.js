/**
 * AEGIS Safe Database Restore Utility
 * Usage: node scripts/restore-backup.js [backup_file_name]
 * 
 * Safety gates:
 * 1. Checks if AEGIS backend is running; refuses to restore over an active database.
 * 2. Verifies SQLite integrity (PRAGMA integrity_check) of backup before touching live DB.
 * 3. Creates a pre-restore safety copy of aegis.sqlite before replacement.
 * 4. Confirms post-restore database integrity on disk.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const initSqlJs = require('../backend/node_modules/sql.js');

const rootDir = path.resolve(__dirname, '..');
const dbDir = path.join(rootDir, 'database');
const backupsDir = path.join(dbDir, 'backups');
const liveDbPath = path.join(dbDir, 'aegis.sqlite');

/**
 * Check if AEGIS backend is currently active on port 3000
 */
function isServerRunning(port = 3000) {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/health',
      method: 'GET',
      timeout: 1000
    }, (res) => {
      resolve(true);
    });

    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}

/**
 * Validate SQLite database buffer integrity
 */
async function validateDbBuffer(buffer, label = 'Database') {
  const SQL = await initSqlJs();
  const db = new SQL.Database(buffer);
  try {
    const integrityStmt = db.prepare('PRAGMA integrity_check');
    let integrity = 'unknown';
    if (integrityStmt.step()) integrity = integrityStmt.getAsObject().integrity_check;
    integrityStmt.free();

    const tableStmt = db.prepare("SELECT count(*) as count FROM sqlite_master WHERE type='table'");
    let tableCount = 0;
    if (tableStmt.step()) tableCount = tableStmt.getAsObject().count;
    tableStmt.free();

    const userStmt = db.prepare('SELECT count(*) as count FROM users');
    let userCount = 0;
    if (userStmt.step()) userCount = userStmt.getAsObject().count;
    userStmt.free();

    return {
      valid: integrity === 'ok',
      integrity,
      tableCount,
      userCount
    };
  } finally {
    db.close();
  }
}

async function main() {
  console.log('=== AEGIS DATABASE RESTORE UTILITY ===\n');

  // 1. Check if server is running
  const running = await isServerRunning(3000);
  if (running) {
    console.error('[-] ERROR: AEGIS backend server is currently running on port 3000.');
    console.error('    Restoring over an active SQLite database while connected causes corruption.');
    console.error('    Please stop AEGIS (Ctrl+C in server window) and rerun this restore command.\n');
    process.exit(1);
  }

  // Ensure backups directory exists
  if (!fs.existsSync(backupsDir)) {
    console.error(`[-] ERROR: Backups directory not found at: ${backupsDir}`);
    process.exit(1);
  }

  const backupFiles = fs.readdirSync(backupsDir).filter(f => f.endsWith('.sqlite'));
  if (backupFiles.length === 0) {
    console.error(`[-] No .sqlite backup files found in: ${backupsDir}`);
    process.exit(1);
  }

  // 2. Identify target backup
  const requestedFile = process.argv[2];
  let targetBackupPath = null;

  if (requestedFile) {
    if (fs.existsSync(requestedFile)) {
      targetBackupPath = path.resolve(requestedFile);
    } else if (fs.existsSync(path.join(backupsDir, requestedFile))) {
      targetBackupPath = path.join(backupsDir, requestedFile);
    } else {
      console.error(`[-] ERROR: Specified backup file not found: "${requestedFile}"`);
    }
  }

  if (!targetBackupPath) {
    console.log('Available verified backup checkpoints:');
    for (let i = 0; i < backupFiles.length; i++) {
      const bFile = backupFiles[i];
      const stat = fs.statSync(path.join(backupsDir, bFile));
      console.log(`  [${i + 1}] ${bFile} (${stat.size} bytes, modified ${stat.mtime.toISOString()})`);
    }
    console.log('\nUsage:');
    console.log(`  node scripts/restore-backup.js <backup_file_name>\n`);
    console.log('Example:');
    console.log(`  node scripts/restore-backup.js ${backupFiles[backupFiles.length - 1]}\n`);
    process.exit(0);
  }

  console.log(`[i] Selected backup: ${targetBackupPath}`);

  // 3. Verify backup file integrity before touching live database
  console.log('[i] Verifying backup database integrity...');
  const backupBuffer = fs.readFileSync(targetBackupPath);
  const backupCheck = await validateDbBuffer(backupBuffer, 'Backup');

  if (!backupCheck.valid) {
    console.error(`[-] ERROR: Backup integrity check failed: ${backupCheck.integrity}. Aborting restore.`);
    process.exit(1);
  }

  console.log(`[✔] Backup integrity verified: status=${backupCheck.integrity}, tables=${backupCheck.tableCount}, users=${backupCheck.userCount}`);

  // 4. Create pre-restore safety copy of current live database
  if (fs.existsSync(liveDbPath)) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const safetyCopyPath = path.join(backupsDir, `aegis_pre_restore_safety_${ts}.sqlite`);
    fs.copyFileSync(liveDbPath, safetyCopyPath);
    console.log(`[✔] Created safety checkpoint of current database: ${path.basename(safetyCopyPath)}`);
  }

  // 5. Replace live database with validated backup
  fs.copyFileSync(targetBackupPath, liveDbPath);
  console.log(`[✔] Successfully restored database from: ${path.basename(targetBackupPath)}`);

  // 6. Post-restore disk verification
  const restoredBuffer = fs.readFileSync(liveDbPath);
  const liveCheck = await validateDbBuffer(restoredBuffer, 'Live');
  if (liveCheck.valid && liveCheck.tableCount === backupCheck.tableCount) {
    console.log(`[✔] Live database verified on disk: ${liveDbPath} (${liveCheck.userCount} users, ${liveCheck.tableCount} tables)`);
    console.log('\n>>> RESTORE COMPLETE — YOU MAY NOW SAFELY RESTART AEGIS <<<\n');
  } else {
    console.error('[-] WARNING: Restored database validation mismatch. Check backups directory.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('[-] Restore error:', err.message);
  process.exit(1);
});
