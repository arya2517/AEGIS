const { getOne, getAll } = require('../database/helpers');

class AuditLogService {
  listLogs(limit = 50, moduleName, action) {
    try {
      let sql = `SELECT * FROM audit_logs WHERE 1=1`;
      const params = [];
      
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

  getLog(id) {
    try {
      return getOne(`SELECT * FROM audit_logs WHERE id = ?`, [id]);
    } catch (err) {
      return null;
    }
  }

  getStats() {
    try {
      return getAll(`SELECT module, action, COUNT(*) as count FROM audit_logs GROUP BY module, action ORDER BY count DESC`);
    } catch (err) {
      return [];
    }
  }
}

module.exports = new AuditLogService();
