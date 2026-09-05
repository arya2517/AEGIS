const { generateId, run, getOne, getAll } = require('../database/helpers');

class MemoryService {
  addMemory(content, category = 'other', importance = 0.5, source = null) {
    try {
      const id = generateId();
      const now = new Date().toISOString();
      const userId = 'default-user';
      run(
        `INSERT INTO memories (id, user_id, category, content, importance, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, category, content, importance, source, now, now]
      );
      return this.getMemory(id);
    } catch (err) {
      return null;
    }
  }

  getMemory(id) {
    try {
      return getOne(`SELECT * FROM memories WHERE id = ? AND deleted_at IS NULL`, [id]);
    } catch (err) {
      return null;
    }
  }

  listMemories(category, limit = 50) {
    try {
      if (category) {
        return getAll(`SELECT * FROM memories WHERE category = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT ?`, [category, limit]);
      }
      return getAll(`SELECT * FROM memories WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT ?`, [limit]);
    } catch (err) {
      return [];
    }
  }

  updateMemory(id, updates) {
    try {
      const { content, category, importance } = updates;
      const now = new Date().toISOString();
      let sql = `UPDATE memories SET updated_at = ?`;
      const params = [now];
      
      if (content !== undefined) { sql += `, content = ?`; params.push(content); }
      if (category !== undefined) { sql += `, category = ?`; params.push(category); }
      if (importance !== undefined) { sql += `, importance = ?`; params.push(importance); }
      
      sql += ` WHERE id = ? AND deleted_at IS NULL`;
      params.push(id);
      
      run(sql, params);
      return this.getMemory(id);
    } catch (err) {
      return null;
    }
  }

  deleteMemory(id) {
    try {
      const now = new Date().toISOString();
      run(`UPDATE memories SET deleted_at = ?, updated_at = ? WHERE id = ?`, [now, now, id]);
      return true;
    } catch (err) {
      return false;
    }
  }

  clearMemories(category) {
    try {
      const now = new Date().toISOString();
      if (category) {
        run(`UPDATE memories SET deleted_at = ?, updated_at = ? WHERE category = ? AND deleted_at IS NULL`, [now, now, category]);
      } else {
        run(`UPDATE memories SET deleted_at = ?, updated_at = ? WHERE deleted_at IS NULL`, [now, now]);
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  searchMemories(query) {
    try {
      const searchPattern = `%${query}%`;
      return getAll(`SELECT * FROM memories WHERE content LIKE ? AND deleted_at IS NULL ORDER BY created_at DESC`, [searchPattern]);
    } catch (err) {
      return [];
    }
  }
}

module.exports = new MemoryService();
