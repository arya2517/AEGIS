const logger = require('../utils/logger');

class AuditService {
  constructor() {
    this.logs = [];
  }

  logAction({ userId = 'system', action, module, resourceType, resourceId, result, metadata = {} }) {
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
  }

  getRecentLogs(limit = 50) {
    return this.logs.slice(0, limit);
  }
}

module.exports = new AuditService();
