const { getOne, getAll } = require('../database/helpers');

class AuditLogService {
  listLogs(limit = 50, moduleName, action, userId = 'default-user') {
    try {
      let sql = `SELECT * FROM audit_logs WHERE user_id = ?`;
      const params = [userId];
      
      if (moduleName) {
        sql += ` AND module = ?`;
        params.push(moduleName);
      }
      
      if (action) {
        sql += ` AND action = ?`;
        params.push(action);
      }
      
      sql += ` ORDER BY created_at DESC LIMIT ?`;
      params.push(limit);
      
      return getAll(sql, params);
    } catch (err) {
      return [];
    }
  }

  getLog(id, userId = 'default-user') {
    try {
      return getOne(`SELECT * FROM audit_logs WHERE id = ? AND user_id = ?`, [id, userId]);
    } catch (err) {
      return null;
    }
  }

  getStats(userId = 'default-user') {
    try {
      return getAll(`SELECT module, action, COUNT(*) as count FROM audit_logs WHERE user_id = ? GROUP BY module, action ORDER BY count DESC`, [userId]);
    } catch (err) {
      return [];
    }
  }
}

module.exports = new AuditLogService();
