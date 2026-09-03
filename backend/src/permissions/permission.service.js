const { PermissionState, PermissionCategory, Permission } = require('./permission.model');
const auditService = require('../services/audit.service');

class PermissionService {
  constructor() {
    this.permissions = new Map();
    Object.values(PermissionCategory).forEach(category => {
      this.permissions.set(category, new Permission(category));
    });
  }

  checkPermission(category) {
    const perm = this.permissions.get(category);
    return perm ? perm.state : PermissionState.DENIED;
  }

  grantPermission(category, userId = 'system') {
    if (this.permissions.has(category)) {
      const perm = new Permission(category, PermissionState.GRANTED, userId);
      this.permissions.set(category, perm);
      auditService.logAction({
        action: 'grant_permission',
        module: 'permissions',
        resourceType: 'permission',
        resourceId: category,
        result: 'success',
        userId
      });
      return true;
    }
    return false;
  }

  revokePermission(category, userId = 'system') {
    if (this.permissions.has(category)) {
      const perm = new Permission(category, PermissionState.REVOKED);
      perm.revokedAt = new Date().toISOString();
      this.permissions.set(category, perm);
      auditService.logAction({
        action: 'revoke_permission',
        module: 'permissions',
        resourceType: 'permission',
        resourceId: category,
        result: 'success',
        userId
      });
      return true;
    }
    return false;
  }

  requestPermission(category) {
    if (this.permissions.has(category)) {
      const current = this.checkPermission(category);
      if (current !== PermissionState.GRANTED) {
        const perm = new Permission(category, PermissionState.REQUESTED);
        this.permissions.set(category, perm);
        auditService.logAction({
          action: 'request_permission',
          module: 'permissions',
          resourceType: 'permission',
          resourceId: category,
          result: 'success'
        });
      }
      return true;
    }
    return false;
  }

  listPermissions() {
    const list = {};
    for (const [key, value] of this.permissions.entries()) {
      list[key] = value.state;
    }
    return list;
  }
}

module.exports = new PermissionService();
