const { generateId, run, getOne, getAll } = require('../database/helpers');

class TaskService {
  createTask(title, description, priority, type) {
    try {
      const id = generateId();
      const now = new Date().toISOString();
      const userId = 'default-user';
      run(
        `INSERT INTO tasks (id, user_id, title, description, priority, type, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, title || null, description || null, priority || 'medium', type || 'general', 'pending', now, now]
      );
      return { id, title: title || null, description: description || null, priority: priority || 'medium', type: type || 'general', status: 'pending', created_at: now };
    } catch (err) {
      return null;
    }
  }

  getTask(id) {
    try {
      return getOne(`SELECT * FROM tasks WHERE id = ?`, [id]);
    } catch (err) {
      return null;
    }
  }

  listTasks(status, limit = 50) {
    try {
      if (status) {
        return getAll(`SELECT * FROM tasks WHERE status = ? ORDER BY created_at DESC LIMIT ?`, [status, limit]);
      }
      return getAll(`SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?`, [limit]);
    } catch (err) {
      return [];
    }
  }

  updateTask(id, updates) {
    try {
      const { title, description, status, priority } = updates;
      const now = new Date().toISOString();
      let sql = `UPDATE tasks SET updated_at = ?`;
      const params = [now];
      
      if (title !== undefined) { sql += `, title = ?`; params.push(title); }
      if (description !== undefined) { sql += `, description = ?`; params.push(description); }
      if (status !== undefined) { sql += `, status = ?`; params.push(status); }
      if (priority !== undefined) { sql += `, priority = ?`; params.push(priority); }
      
      sql += ` WHERE id = ?`;
      params.push(id);
      
      run(sql, params);
      return this.getTask(id);
    } catch (err) {
      return null;
    }
  }

  deleteTask(id) {
    try {
      run(`DELETE FROM tasks WHERE id = ?`, [id]);
      return true;
    } catch (err) {
      return false;
    }
  }

  completeTask(id) {
    try {
      const now = new Date().toISOString();
      run(`UPDATE tasks SET status = 'completed', last_run_at = ?, updated_at = ? WHERE id = ?`, [now, now, id]);
      return this.getTask(id);
    } catch (err) {
      return null;
    }
  }
}

module.exports = new TaskService();
