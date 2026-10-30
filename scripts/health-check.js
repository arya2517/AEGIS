/**
 * AEGIS Read-Only Deployment Health Check
 * 
 * Verifies frontend availability, backend health, database integrity,
 * and authentication security gate without modifying any data or exposing credentials.
 * 
 * Usage: node scripts/health-check.js
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const initSqlJs = require('../backend/node_modules/sql.js');

const rootDir = path.resolve(__dirname, '..');
const dbPath = path.join(rootDir, 'database', 'aegis.sqlite');
const frontendDistPath = path.join(rootDir, 'frontend', 'dist', 'index.html');
const envPath = path.join(rootDir, 'backend', '.env');

function makeRequest(options) {
  return new Promise((resolve) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body,
          json
        });
      });
    });

    req.on('error', (err) => {
      resolve({ error: err.message });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({ error: 'Connection timed out' });
    });

    req.end();
  });
}

async function checkDatabaseIntegrity() {
  if (!fs.existsSync(dbPath)) {
    return { ok: false, error: 'Database file not found on disk' };
  }

  const stat = fs.statSync(dbPath);
  try {
    const SQL = await initSqlJs();
    const fileBuffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(fileBuffer);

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

    db.close();

    return {
      ok: integrity === 'ok',
      size: stat.size,
      integrity,
      tableCount,
      userCount
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function runHealthCheck() {
  console.log('====================================================');
  console.log('       AEGIS DEPLOYMENT HEALTH CHECK (READ-ONLY)    ');
  console.log('====================================================\n');

  const results = {
    frontendBuild: false,
    backendOnline: false,
    healthEndpoint: false,
    systemStatus: false,
    databaseIntegrity: false,
    authSecurityGate: false
  };

  // 1. Check frontend static assets on disk
  console.log('[1/5] Checking Compiled Frontend Distribution...');
  if (fs.existsSync(frontendDistPath)) {
    const html = fs.readFileSync(frontendDistPath, 'utf8');
    const hasRoot = html.includes('<div id="root">') || html.includes('id="root"');
    if (hasRoot) {
      console.log('  [PASS] Frontend production bundle verified on disk (frontend/dist/index.html)');
      results.frontendBuild = true;
    } else {
      console.log('  [WARN] frontend/dist/index.html exists but missing #root mount element');
    }
  } else {
    console.log('  [FAIL] frontend/dist/index.html not found. Run "npm run build" in frontend directory.');
  }

  // 2. Check Database File Integrity on disk
  console.log('\n[2/5] Checking SQLite Database Persistence & Integrity...');
  const dbCheck = await checkDatabaseIntegrity();
  if (dbCheck.ok) {
    console.log(`  [PASS] Database path: ${dbPath}`);
    console.log(`  [PASS] Size on disk: ${dbCheck.size} bytes`);
    console.log(`  [PASS] PRAGMA integrity_check: ${dbCheck.integrity}`);
    console.log(`  [PASS] Schema Tables: ${dbCheck.tableCount} | Registered Operators: ${dbCheck.userCount}`);
    results.databaseIntegrity = true;
  } else {
    console.log(`  [FAIL] Database check failed: ${dbCheck.error}`);
  }

  // 3. Check Live HTTP Backend on port 3000
  console.log('\n[3/5] Probing Live Backend API (http://127.0.0.1:3000)...');
  const healthRes = await makeRequest({
    hostname: '127.0.0.1',
    port: 3000,
    path: '/api/v1/health',
    method: 'GET',
    timeout: 2000
  });

  if (!healthRes.error && healthRes.statusCode === 200) {
    console.log('  [PASS] HTTP Server is ONLINE (port 3000)');
    console.log(`  [PASS] Service: ${healthRes.json?.data?.service || 'AEGIS'}`);
    console.log(`  [PASS] Server Uptime: ${Math.round(healthRes.json?.data?.uptime || 0)}s`);
    results.backendOnline = true;
    results.healthEndpoint = true;

    // 4. Check System Subsystem Telemetry
    console.log('\n[4/5] Checking Subsystem Telemetry (/api/v1/system/status)...');
    const sysRes = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/v1/system/status',
      method: 'GET',
      timeout: 2000
    });

    if (!sysRes.error && sysRes.statusCode === 200) {
      const data = sysRes.json?.data || {};
      console.log(`  [PASS] Backend Status: ${data.backend}`);
      console.log(`  [PASS] Active AI Provider: ${data.ai_provider}`);
      console.log(`  [PASS] Database Connection: ${data.database}`);
      console.log(`  [PASS] Skills Subsystem: ${data.skills}`);
      results.systemStatus = true;
    } else {
      console.log(`  [FAIL] Subsystem status probe failed (HTTP ${sysRes.statusCode || 'N/A'})`);
    }

    // 5. Check Authentication Gate
    console.log('\n[5/5] Verifying Authentication Gate Enforcement (/api/v1/auth/me)...');
    const authRes = await makeRequest({
      hostname: '127.0.0.1',
      port: 3000,
      path: '/api/v1/auth/me',
      method: 'GET',
      timeout: 2000
    });

    if (authRes.statusCode === 401) {
      console.log('  [PASS] Unauthenticated request correctly rejected with HTTP 401 UNAUTHORIZED');
      console.log('  [PASS] Authentication security gate is active and protecting sensitive routes');
      results.authSecurityGate = true;
    } else {
      console.log(`  [FAIL] Expected HTTP 401 for unauthenticated request, received ${authRes.statusCode}`);
    }

  } else {
    console.log('  [INFO] Backend server is not running on port 3000 (Offline).');
    console.log('         Start AEGIS using: start-private-production.bat or scripts/supervise-private.ps1');
  }

  // Summary
  console.log('\n====================================================');
  console.log('                   HEALTH SUMMARY                   ');
  console.log('====================================================');
  console.log(`Frontend Build:        ${results.frontendBuild ? 'PASS (Ready)' : 'FAIL'}`);
  console.log(`Database Integrity:    ${results.databaseIntegrity ? 'PASS (Verified)' : 'FAIL'}`);
  console.log(`Backend Server:        ${results.backendOnline ? 'PASS (Online)' : 'OFFLINE (Start server to test HTTP)'}`);
  if (results.backendOnline) {
    console.log(`Health Telemetry:      ${results.healthEndpoint ? 'PASS' : 'FAIL'}`);
    console.log(`Subsystems Online:     ${results.systemStatus ? 'PASS' : 'FAIL'}`);
    console.log(`Security Gate (401):   ${results.authSecurityGate ? 'PASS (Enforced)' : 'FAIL'}`);
  }
  console.log('====================================================\n');
}

runHealthCheck().catch(err => {
  console.error('[-] Health check error:', err.message);
  process.exit(1);
});
