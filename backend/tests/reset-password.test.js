const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const initSqlJs = require('sql.js');
const { verifyPassword } = require('../src/utils/password');

const projectRoot = path.resolve(__dirname, '../..');
const resetScript = path.join(projectRoot, 'scripts', 'reset-password.js');

describe('local password reset CLI', () => {
  let tempDir;
  let dbPath;
  let env;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegis-password-reset-'));
    dbPath = path.join(tempDir, 'aegis.sqlite');
    env = {
      ...process.env,
      NODE_ENV: 'development',
      DB_PATH: dbPath,
      AEGIS_ADMIN_PASSWORD: 'Initial-admin-passphrase-123!'
    };
    const initializeDb = `
      const connection = require('./backend/src/database/connection');
      (async () => {
        await connection.initialize();
        const db = connection.getDatabase();
        db.run('INSERT INTO sessions (id, user_id, secret_hash, expires_at) VALUES (?, ?, ?, ?)',
          ['reset-session', 'default-user', 'test-secret-hash', '2099-01-01T00:00:00.000Z']);
        connection.saveToDisk(process.env.DB_PATH);
        connection.close();
      })().catch(error => { console.error(error); process.exitCode = 1; });
    `;
    execFileSync(process.execPath, ['-e', initializeDb], { cwd: projectRoot, env, encoding: 'utf8' });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function readDatabase() {
    const SQL = await initSqlJs();
    return new SQL.Database(fs.readFileSync(dbPath));
  }

  it('updates the password, invalidates sessions, and writes an audit event', async () => {
    const password = 'Updated-owner-password-456!';
    const output = execFileSync(process.execPath, [resetScript, 'admin'], {
      cwd: projectRoot,
      env: { ...env, AEGIS_RESET_PASSWORD: password },
      encoding: 'utf8'
    });

    expect(output).toContain('Password reset for admin');
    expect(output).toContain('Revoked 1 active session(s).');
    expect(output).not.toContain(password);

    const db = await readDatabase();
    try {
      const user = db.exec("SELECT password_hash FROM users WHERE id = 'default-user'")[0].values[0][0];
      const sessions = db.exec("SELECT COUNT(*) FROM sessions WHERE user_id = 'default-user'")[0].values[0][0];
      const events = db.exec("SELECT COUNT(*) FROM audit_logs WHERE action = 'cli_password_reset'")[0].values[0][0];
      expect(await verifyPassword(password, user)).toBe(true);
      expect(sessions).toBe(0);
      expect(events).toBe(1);
    } finally {
      db.close();
    }
  });

  it('prints a generated password once when no custom password is provided', async () => {
    const generatedEnv = { ...env };
    delete generatedEnv.AEGIS_RESET_PASSWORD;
    const output = execFileSync(process.execPath, [resetScript, 'admin'], {
      cwd: projectRoot,
      env: generatedEnv,
      encoding: 'utf8'
    });
    const generatedPassword = output.match(/Generated password \(shown once\): (\S+)/)?.[1];
    expect(generatedPassword).toMatch(/^Aegis-[0-9a-f]{36}!$/);

    const db = await readDatabase();
    try {
      const passwordHash = db.exec("SELECT password_hash FROM users WHERE id = 'default-user'")[0].values[0][0];
      const sessions = db.exec("SELECT COUNT(*) FROM sessions WHERE user_id = 'default-user'")[0].values[0][0];
      expect(await verifyPassword(generatedPassword, passwordHash)).toBe(true);
      expect(sessions).toBe(0);
    } finally {
      db.close();
    }
  });

  it('rejects an unknown account without changing the database', async () => {
    expect(() => execFileSync(process.execPath, [resetScript, 'missing-user'], {
      cwd: projectRoot,
      env,
      encoding: 'utf8'
    })).toThrow(/not found/);

    const db = await readDatabase();
    try {
      const sessions = db.exec("SELECT COUNT(*) FROM sessions WHERE user_id = 'default-user'")[0].values[0][0];
      expect(sessions).toBe(1);
    } finally {
      db.close();
    }
  });
});
