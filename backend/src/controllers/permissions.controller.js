const { success, error } = require('../utils/response');
const permissionService = require('../permissions/permission.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listPermissions = (req, res, next) => {
  try {
    const list = permissionService.listPermissions(getUserId(req));
    success(res, list);
  } catch (err) {
    next(err);
  }
};

const grantPermission = (req, res, next) => {
  try {
    const { category } = req.params;
    const userId = getUserId(req);
    const ok = permissionService.grantPermission(category, userId);
    if (!ok) {
      return error(res, 'INVALID_CATEGORY', `Unknown permission category: ${category}`, 400);
    }
    success(res, { category, state: 'GRANTED' });
  } catch (err) {
    next(err);
  }
};

const revokePermission = (req, res, next) => {
  try {
    const { category } = req.params;
    const userId = getUserId(req);
    const ok = permissionService.revokePermission(category, userId);
    if (!ok) {
      return error(res, 'INVALID_CATEGORY', `Unknown permission category: ${category}`, 400);
    }
    success(res, { category, state: 'REVOKED' });
  } catch (err) {
    next(err);
  }
};

const requestPermission = (req, res, next) => {
  try {
    const { category } = req.params;
    const userId = getUserId(req);
    const ok = permissionService.requestPermission(category, userId);
    if (!ok) {
      return error(res, 'INVALID_CATEGORY', `Unknown permission category: ${category}`, 400);
    }
    success(res, { category, state: 'REQUESTED' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPermissions,
  grantPermission,
  revokePermission,
  requestPermission
};
