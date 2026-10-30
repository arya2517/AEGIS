const { generateId, run, getOne, getAll } = require('../database/helpers');

class TaskService {
  createTask(title, description, priority, type, userId = 'default-user') {
    try {
      const id = generateId();
      const now = new Date().toISOString();
      run(
        `INSERT INTO tasks (id, user_id, title, description, priority, type, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, title || null, description || null, priority || 'medium', type || 'general', 'pending', now, now]
      );
      return { id, user_id: userId, title: title || null, description: description || null, priority: priority || 'medium', type: type || 'general', status: 'pending', created_at: now };
    } catch (err) {
      return null;
    }
  }

  getTask(id, userId = 'default-user') {
    try {
      return getOne(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`, [id, userId]);
    } catch (err) {
      return null;
    }
  }

  listTasks(status, limit = 50, userId = 'default-user') {
    try {
      if (status) {
        return getAll(`SELECT * FROM tasks WHERE user_id = ? AND status = ? ORDER BY created_at DESC LIMIT ?`, [userId, status, limit]);
      }
      return getAll(`SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`, [userId, limit]);
    } catch (err) {
      return [];
    }
  }

  updateTask(id, updates, userId = 'default-user') {
    try {
      const existing = this.getTask(id, userId);
      if (!existing) return null;

      const { title, description, status, priority } = updates;
      const now = new Date().toISOString();
      let sql = `UPDATE tasks SET updated_at = ?`;
      const params = [now];
      
      if (title !== undefined) { sql += `, title = ?`; params.push(title); }
      if (description !== undefined) { sql += `, description = ?`; params.push(description); }
      if (status !== undefined) { sql += `, status = ?`; params.push(status); }
      if (priority !== undefined) { sql += `, priority = ?`; params.push(priority); }
      
      sql += ` WHERE id = ? AND user_id = ?`;
      params.push(id, userId);
      
      run(sql, params);
      return this.getTask(id, userId);
    } catch (err) {
      return null;
    }
  }

  deleteTask(id, userId = 'default-user') {
    try {
      const existing = this.getTask(id, userId);
      if (!existing) return false;
      run(`DELETE FROM tasks WHERE id = ? AND user_id = ?`, [id, userId]);
      return true;
    } catch (err) {
      return false;
    }
  }

  completeTask(id, userId = 'default-user') {
    try {
      const existing = this.getTask(id, userId);
      if (!existing) return null;
      const now = new Date().toISOString();
      run(`UPDATE tasks SET status = 'completed', last_run_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`, [now, now, id, userId]);
      return this.getTask(id, userId);
    } catch (err) {
      return null;
    }
  }
}

module.exports = new TaskService();
