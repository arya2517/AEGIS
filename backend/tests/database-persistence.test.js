const fs = require('fs');
const os = require('os');
const path = require('path');

describe('Database initialization and file persistence', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousDbPath = process.env.DB_PATH;
  let tempDir;
  let database;

  afterAll(() => {
    database?.close();
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    if (previousDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = previousDbPath;
  });

  it('initializes the schema and persists database changes across connections', async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aegis-db-test-'));
    const dbPath = path.join(tempDir, 'persistence.sqlite');
    process.env.NODE_ENV = 'development';
    process.env.DB_PATH = dbPath;

    jest.isolateModules(() => {
      database = require('../src/database/connection');
    });
    const [firstInitialization, concurrentInitialization] = await Promise.all([
      database.initialize(),
      database.initialize()
    ]);
    expect(firstInitialization).toBe(concurrentInitialization);

    expect(database.isConnected()).toBe(true);
    const firstConnection = database.getDatabase();
    firstConnection.run('CREATE TABLE persistence_probe (value TEXT NOT NULL)');
    firstConnection.run("INSERT INTO persistence_probe (value) VALUES ('saved')");
    database.saveToDisk(dbPath);
    database.close();

    expect(fs.existsSync(dbPath)).toBe(true);
    let reopenedDatabase;
    jest.isolateModules(() => {
      reopenedDatabase = require('../src/database/connection');
    });
    await reopenedDatabase.initialize();

    const result = reopenedDatabase.getDatabase().exec('SELECT value FROM persistence_probe');
    expect(result[0].values[0][0]).toBe('saved');
    expect(reopenedDatabase.isConnected()).toBe(true);
    database = reopenedDatabase;
  });
});
