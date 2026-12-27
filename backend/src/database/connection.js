const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');
const { runMigrations } = require('./migration');

let db = null;
let SQL = null;
let initializationPromise = null;

function initializeSchema(database, dbDir) {
  const schemaPaths = [
    path.join(dbDir, 'schema.sql'),
    path.join(__dirname, 'schema.sql')
  ];

  for (const schemaPath of [...new Set(schemaPaths)]) {
    try {
      const schema = fs.readFileSync(schemaPath, 'utf-8').replace(/^\uFEFF/, '');
      database.run(schema);
      database.run("INSERT OR IGNORE INTO users (id, username, password_hash) VALUES ('default-user', 'user', 'hash')");
      logger.info('Database schema initialized', { source: schemaPath });
      return true;
    } catch (err) {
      if (err.code !== 'ENOENT' && err.code !== 'EACCES' && err.code !== 'EPERM') {
        logger.warn('Unable to initialize schema candidate', { source: schemaPath, error: err.message });
      }
    }
  }

  logger.error('No readable database schema was found');
  return false;
}

/**
 * Initialize the SQLite database connection using sql.js (pure JS, no native deps).
 * Creates the database file and runs the schema if needed.
 */
async function initialize() {
  if (db) return db;
  if (initializationPromise) return initializationPromise;

  initializationPromise = initializeDatabase();
  try {
    return await initializationPromise;
  } finally {
    initializationPromise = null;
  }
}

async function initializeDatabase() {
  if (db) return db;

  try {
    const initSqlJs = require('sql.js');
    SQL = await initSqlJs();

    const isTest = process.env.NODE_ENV === 'test' || process.env.DB_PATH === ':memory:';
    const dbDir = path.join(__dirname, '..', '..', '..', 'database');
    const dbPath = process.env.DB_PATH || path.join(dbDir, 'aegis.sqlite');

    if (isTest) {
      db = new SQL.Database();
      db.run('PRAGMA foreign_keys = ON');
      initializeSchema(db, dbDir);
      runMigrations(db);
      return db;
    }

    // Ensure database directory exists
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Load existing database or create new one
    if (fs.existsSync(dbPath)) {
      const fileBuffer = fs.readFileSync(dbPath);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Prefer the project schema; use the bundled fallback if the shared database
    // folder is missing or unreadable in the current workstation.
    initializeSchema(db, dbDir);

    // Run safe migrations & legacy user preservation
    runMigrations(db);

    // Save to disk
    _saveToDisk(dbPath);

    logger.info('Database connected', { path: dbPath });
    return db;
  } catch (err) {
    logger.warn('Database initialization skipped — sql.js may not be installed', {
      error: err.message
    });
    return null;
  }
}

/**
 * Save the in-memory database to disk.
 */
function _saveToDisk(dbPath) {
  if (!db || process.env.NODE_ENV === 'test' || process.env.DB_PATH === ':memory:') return;
  try {
    const dbDir = path.join(__dirname, '..', '..', '..', 'database');
    const filePath = dbPath || process.env.DB_PATH || path.join(dbDir, 'aegis.sqlite');
    const fileDir = path.dirname(filePath);
    if (!fs.existsSync(fileDir)) fs.mkdirSync(fileDir, { recursive: true });
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(filePath, buffer);
  } catch (err) {
    logger.error('Failed to save database to disk', { error: err.message });
  }
}

/**
 * Get the database instance.
 * Returns null if database is not initialized.
 */
function getDatabase() {
  return db;
}

/**
 * Close the database connection gracefully.
 */
function close() {
  if (db) {
    // Save before closing
    _saveToDisk();
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

/**
 * Check if the database is connected and operational.
 */
function isConnected() {
  if (!db) return false;
  try {
    db.exec('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  initialize,
  initializeSchema,
  getDatabase,
  close,
  isConnected,
  saveToDisk: _saveToDisk
};
