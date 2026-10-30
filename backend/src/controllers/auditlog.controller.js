const { success, error } = require('../utils/response');
const auditLogService = require('../services/auditlog.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listLogs = (req, res) => {
  const { limit, module: moduleName, action } = req.query;
  const logs = auditLogService.listLogs(limit ? parseInt(limit, 10) : 50, moduleName, action, getUserId(req));
  return success(res, logs);
};

const getLog = (req, res) => {
  const { id } = req.params;
  const log = auditLogService.getLog(id, getUserId(req));
  if (!log) {
    return error(res, 'NOT_FOUND', 'Audit log not found', 404);
  }
  return success(res, log);
};

const getStats = (req, res) => {
  const stats = auditLogService.getStats(getUserId(req));
  return success(res, stats);
};

module.exports = {
  listLogs,
  getLog,
  getStats
};
