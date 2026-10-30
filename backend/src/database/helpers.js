const { getDatabase, saveToDisk } = require('./connection');
const crypto = require('crypto');

function generateId() { return crypto.randomUUID(); }

// Run INSERT/UPDATE/DELETE
function run(sql, params = {}) {
  const db = getDatabase();
  if (!db) throw new Error('Database not available');
  const res = db.run(sql, params);
  saveToDisk();
  return res;
}

// Get single row
function getOne(sql, params = {}) {
  const db = getDatabase();
  if (!db) return null;
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let result = null;
  if (stmt.step()) {
    result = stmt.getAsObject();
  }
  stmt.free();
  return result;
}

// Get multiple rows
function getAll(sql, params = {}) {
  const db = getDatabase();
  if (!db) return [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

module.exports = { generateId, run, getOne, getAll };
