const { generateId, run, getOne, getAll } = require('../database/helpers');

class MemoryService {
  addMemory(content, category = 'other', importance = 0.5, source = null, userId = 'default-user') {
    try {
      const cleanContent = typeof content === 'string' ? content.trim() : '';
      if (!cleanContent) return null;

      // Duplicate detection: refresh timestamp and importance if identical memory exists
      const existing = getOne(
        `SELECT id FROM memories WHERE user_id = ? AND category = ? AND content = ? AND deleted_at IS NULL`,
        [userId, category, cleanContent]
      );
      if (existing) {
        const now = new Date().toISOString();
        run(
          `UPDATE memories SET importance = MAX(importance, ?), updated_at = ? WHERE id = ?`,
          [importance, now, existing.id]
        );
        return this.getMemory(existing.id, userId);
      }

      const id = generateId();
      const now = new Date().toISOString();
      run(
        `INSERT INTO memories (id, user_id, category, content, importance, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, category, cleanContent, importance, source, now, now]
      );
      return this.getMemory(id, userId);
    } catch (err) {
      const logger = require('../utils/logger');
      logger.error('addMemory error: ' + err.message);
      return null;
    }
  }

  getMemory(id, userId = 'default-user') {
    try {
      return getOne(`SELECT * FROM memories WHERE id = ? AND user_id = ? AND deleted_at IS NULL`, [id, userId]);
    } catch (err) {
      const logger = require('../utils/logger');
      logger.error('getMemory error: ' + err.message);
      return null;
    }
  }

  listMemories(category, limit = 50, userId = 'default-user') {
    try {
      if (category) {
        return getAll(
          `SELECT * FROM memories WHERE user_id = ? AND category = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT ?`,
          [userId, category, limit]
        );
      }
      return getAll(
        `SELECT * FROM memories WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT ?`,
        [userId, limit]
      );
    } catch (err) {
      return [];
    }
  }

  updateMemory(id, updates, userId = 'default-user') {
    try {
      const existing = this.getMemory(id, userId);
      if (!existing) return null;

      const { content, category, importance } = updates;
      const now = new Date().toISOString();
      let sql = `UPDATE memories SET updated_at = ?`;
      const params = [now];
      
      if (content !== undefined) { sql += `, content = ?`; params.push(content); }
      if (category !== undefined) { sql += `, category = ?`; params.push(category); }
      if (importance !== undefined) { sql += `, importance = ?`; params.push(importance); }
      
      sql += ` WHERE id = ? AND user_id = ? AND deleted_at IS NULL`;
      params.push(id, userId);
      
      run(sql, params);
      return this.getMemory(id, userId);
    } catch (err) {
      const logger = require('../utils/logger');
      logger.error('updateMemory error: ' + err.message);
      return null;
    }
  }

  deleteMemory(id, userId = 'default-user') {
    try {
      const existing = this.getMemory(id, userId);
      if (!existing) return false;

      const now = new Date().toISOString();
      run(`UPDATE memories SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`, [now, now, id, userId]);
      return true;
    } catch (err) {
      return false;
    }
  }

  clearMemories(category, userId = 'default-user') {
    try {
      const now = new Date().toISOString();
      if (category) {
        run(
          `UPDATE memories SET deleted_at = ?, updated_at = ? WHERE user_id = ? AND category = ? AND deleted_at IS NULL`,
          [now, now, userId, category]
        );
      } else {
        run(
          `UPDATE memories SET deleted_at = ?, updated_at = ? WHERE user_id = ? AND deleted_at IS NULL`,
          [now, now, userId]
        );
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  searchMemories(query, userId = 'default-user') {
    try {
      const searchPattern = `%${query}%`;
      return getAll(
        `SELECT * FROM memories WHERE user_id = ? AND content LIKE ? AND deleted_at IS NULL ORDER BY created_at DESC`,
        [userId, searchPattern]
      );
    } catch (err) {
      return [];
    }
  }

  /**
   * Retrieves memories relevant to an incoming prompt for context injection.
   * Performs user-scoped lexical search and prioritizes durable user preferences.
   * @param {string} prompt
   * @param {string} userId
   * @param {number} [limit=5]
   * @returns {Array<string>} Formatted memory strings
   */
  getRelevantMemories(prompt, userId = 'default-user', limit = 5) {
    try {
      if (!prompt || typeof prompt !== 'string') return [];

      // 1. Fetch durable user preferences
      const preferences = getAll(
        `SELECT content, category FROM memories 
         WHERE user_id = ? AND category = 'preference' AND deleted_at IS NULL 
         ORDER BY importance DESC, updated_at DESC LIMIT 3`,
        [userId]
      );

      // 2. Extract significant keywords (length >= 3, skipping common stopwords)
      const stopWords = new Set([
        'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'what', 'when',
        'where', 'which', 'who', 'how', 'why', 'can', 'could', 'should', 'would',
        'tell', 'about', 'your', 'please', 'does', 'will', 'just', 'more', 'some'
      ]);
      const terms = prompt
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(t => t.length >= 3 && !stopWords.has(t));

      const matchedMemories = new Map();

      // Seed with preferences
      for (const p of preferences) {
        matchedMemories.set(p.content, `${p.content} (Category: preference)`);
      }

      // Query database for matching terms (up to 5 most specific terms)
      const uniqueTerms = Array.from(new Set(terms)).slice(0, 5);
      for (const term of uniqueTerms) {
        const rows = getAll(
          `SELECT content, category, importance FROM memories 
           WHERE user_id = ? AND content LIKE ? AND deleted_at IS NULL 
           ORDER BY importance DESC, updated_at DESC LIMIT ?`,
          [userId, `%${term}%`, limit]
        );
        for (const row of rows) {
          if (!matchedMemories.has(row.content)) {
            matchedMemories.set(row.content, `${row.content} (Category: ${row.category})`);
          }
        }
      }

      return Array.from(matchedMemories.values()).slice(0, limit);
    } catch (err) {
      const logger = require('../utils/logger');
      logger.warn('getRelevantMemories retrieval error: ' + err.message);
      return [];
    }
  }
}

module.exports = new MemoryService();
