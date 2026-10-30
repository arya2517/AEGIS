const { success, error } = require('../utils/response');
const settingsService = require('../services/settings.service');

const getSettings = (req, res, next) => {
  try {
    const settings = settingsService.getSettings();
    success(res, settings);
  } catch (err) {
    next(err);
  }
};

const updateSettings = (req, res, next) => {
  try {
    // SEC-03: Require explicit admin/owner role for mutating global system settings
    const role = req.user && req.user.role;
    if (role !== 'admin' && role !== 'owner') {
      return error(res, 'FORBIDDEN', 'Administrative privileges required to modify system settings', 403);
    }

    if (!req.body || typeof req.body !== 'object') {
      return error(res, 'INVALID_BODY', 'Settings object is required', 400);
    }
    const updated = settingsService.updateSettings(req.body);
    success(res, updated);
  } catch (err) {
    next(err);
  }
};

module.exports = { getSettings, updateSettings };
