const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const initSqlJs = require('sql.js');

const projectRoot = path.resolve(__dirname, '../..');
const migrationScript = path.join(projectRoot, 'scripts', 'migrate-legacy-user.js');

describe('legacy user migration CLI', () => {
  let tempDir;
  let dbPath;
  let env;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegis-legacy-migration-'));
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
        db.run('INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)',
          ['target-user', 'operator', 'operator@example.test', 'test-hash']);
        db.run('INSERT INTO tasks (id, user_id, title, status) VALUES (?, ?, ?, ?)',
          ['legacy-task', 'default-user', 'Legacy task', 'pending']);
        db.run('INSERT INTO memories (id, user_id, category, content) VALUES (?, ?, ?, ?)',
          ['legacy-memory', 'default-user', 'other', 'Legacy memory']);
        connection.saveToDisk(process.env.DB_PATH);
        connection.close();
      })().catch(error => { console.error(error); process.exitCode = 1; });
    `;
    execFileSync(process.execPath, ['-e', initializeDb], { cwd: projectRoot, env, encoding: 'utf8' });
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('transfers legacy records and reports actual row counts', async () => {
    const output = execFileSync(process.execPath, [migrationScript, 'operator'], {
      cwd: projectRoot,
      env,
      encoding: 'utf8'
    });
    expect(output).toContain('tasks: 1');
    expect(output).toContain('memories: 1');
    expect(output).toContain('conversations: 0');

    const SQL = await initSqlJs();
    const db = new SQL.Database(fs.readFileSync(dbPath));
    try {
      expect(db.exec("SELECT user_id FROM tasks WHERE id = 'legacy-task'")[0].values[0][0]).toBe('target-user');
      expect(db.exec("SELECT user_id FROM memories WHERE id = 'legacy-memory'")[0].values[0][0]).toBe('target-user');
    } finally {
      db.close();
    }
  });
});
