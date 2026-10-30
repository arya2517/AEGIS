const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');
const { runMigrations } = require('./migration');

let db = null;
let SQL = null;

/**
 * Initialize the SQLite database connection using sql.js (pure JS, no native deps).
 * Creates the database file and runs the schema if needed.
 */
async function initialize() {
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
      const schemaPath = path.join(dbDir, 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        db.run(schema);
        db.run("INSERT OR IGNORE INTO users (id, username, password_hash) VALUES ('default-user', 'user', 'hash')");
        logger.info('Database test schema initialized');
      }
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

    // Run initial schema
    const schemaPath = path.join(dbDir, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      db.run(schema);
      db.run("INSERT OR IGNORE INTO users (id, username, password_hash) VALUES ('default-user', 'user', 'hash')");
      logger.info('Database schema initialized');
    }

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
    const filePath = dbPath || path.join(dbDir, 'aegis.sqlite');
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
  getDatabase,
  close,
  isConnected,
  saveToDisk: _saveToDisk
};
