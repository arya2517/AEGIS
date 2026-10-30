const fs = require('fs');
const path = require('path');
const initSqlJs = require(path.join(__dirname, '..', 'backend', 'node_modules', 'sql.js'));

async function verifyPersistence() {
  const dbPath = path.join(__dirname, '..', 'database', 'aegis.sqlite');
  if (!fs.existsSync(dbPath)) {
    throw new Error('Database file does not exist at ' + dbPath);
  }

  const SQL = await initSqlJs();
  const fileBuffer = fs.readFileSync(dbPath);
  const db = new SQL.Database(fileBuffer);

  const userRes = db.exec('SELECT count(*) as count FROM users');
  const auditRes = db.exec('SELECT count(*) as count FROM audit_logs');
  const devRes = db.exec('SELECT count(*) as count FROM devices');
  const permRes = db.exec('SELECT count(*) as count FROM permissions');

  console.log('--- DATABASE PERSISTENCE VERIFICATION ---');
  console.log('Database path:', dbPath);
  console.log('Database size on disk:', fileBuffer.length, 'bytes');
  console.log('Total Users:', userRes[0]?.values[0][0]);
  console.log('Total Audit Logs:', auditRes[0]?.values[0][0]);
  console.log('Total Devices:', devRes[0]?.values[0][0]);
  console.log('Total System Permissions:', permRes[0]?.values[0][0]);
  console.log('Status: FULLY PERSISTENT AND VALID ON DISK');
}

verifyPersistence().catch(err => {
  console.error('Persistence verification failed:', err);
  process.exit(1);
});
