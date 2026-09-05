const logger = require('../utils/logger');
const { generateId, run } = require('../database/helpers');

class AuditService {
  constructor() {
    this.logs = [];
  }

  logAction({ userId = 'system', action, module, resourceType, resourceId, result = 'success', metadata = {} }) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      userId,
      action,
      module,
      resourceType,
      resourceId,
      result,
      metadata
    };

    logger.info(`Audit: ${action} on ${resourceType} by ${userId}`, { module, result });
    
    this.logs.unshift(logEntry);
    
    if (this.logs.length > 1000) {
      this.logs.pop();
    }
    
    try {
      const id = generateId();
      run(
        `INSERT INTO audit_logs (id, user_id, action, module, resource_type, resource_id, result, metadata, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, action, module, resourceType || null, resourceId || null, result, JSON.stringify(metadata), logEntry.timestamp]
      );
    } catch (err) {
      logger.error('Failed to write audit log to database', { error: err.message });
    }
  }

  getRecentLogs(limit = 50) {
    return this.logs.slice(0, limit);
  }
}

module.exports = new AuditService();
