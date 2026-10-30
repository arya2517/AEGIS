const { PermissionState, PermissionCategory, Permission } = require('./permission.model');
const auditService = require('../services/audit.service');
const { generateId, run, getOne, getAll } = require('../database/helpers');

class PermissionService {
  constructor() {
    this.validCategories = new Set(Object.values(PermissionCategory));
  }

  _isValidCategory(category) {
    return this.validCategories.has(category);
  }

  _saveToDatabase(category, state, userId = 'default-user') {
    try {
      const now = new Date().toISOString();
      const existing = getOne('SELECT id FROM permissions WHERE user_id = ? AND category = ?', [userId, category]);
      if (existing) {
        run(
          `UPDATE permissions SET state = ?, granted_at = ?, revoked_at = ?, granted_by = ?, updated_at = ? WHERE id = ?`,
          [state, state === PermissionState.GRANTED ? now : null, state === PermissionState.REVOKED ? now : null, userId, now, existing.id]
        );
      } else {
        run(
          `INSERT INTO permissions (id, user_id, category, state, granted_at, revoked_at, granted_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [generateId(), userId, category, state, state === PermissionState.GRANTED ? now : null, state === PermissionState.REVOKED ? now : null, userId, now, now]
        );
      }
    } catch {
      // ignore if db unavailable
    }
  }

  /**
   * Check a permission strictly for the given user.
   * Enforces default-deny: if no record exists for this user, returns DENIED.
   * Never falls back to in-memory state of other users.
   */
  checkPermission(category, userId = 'default-user') {
    if (!this._isValidCategory(category)) {
      return PermissionState.DENIED;
    }
    try {
      const row = getOne('SELECT state FROM permissions WHERE user_id = ? AND category = ?', [userId, category]);
      if (row && row.state) {
        return row.state;
      }
    } catch {
      // database error or offline
    }
    // Default-deny for any unconfigured or ungranted permission
    return PermissionState.DENIED;
  }

  /**
   * Grant permission strictly for the given user.
   */
  grantPermission(category, userId = 'default-user') {
    if (!this._isValidCategory(category)) {
      return false;
    }
    this._saveToDatabase(category, PermissionState.GRANTED, userId);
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

  /**
   * Revoke permission strictly for the given user.
   */
  revokePermission(category, userId = 'default-user') {
    if (!this._isValidCategory(category)) {
      return false;
    }
    this._saveToDatabase(category, PermissionState.REVOKED, userId);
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

  /**
   * Request permission strictly for the given user.
   */
  requestPermission(category, userId = 'default-user') {
    if (!this._isValidCategory(category)) {
      return false;
    }
    const current = this.checkPermission(category, userId);
    if (current !== PermissionState.GRANTED) {
      this._saveToDatabase(category, PermissionState.REQUESTED, userId);
      auditService.logAction({
        action: 'request_permission',
        module: 'permissions',
        resourceType: 'permission',
        resourceId: category,
        result: 'success',
        userId
      });
    }
    return true;
  }

  /**
   * List all permission states for the specific authenticated user.
   * Defaults every valid category to DENIED, overlaid with user-specific records.
   */
  listPermissions(userId = 'default-user') {
    const list = {};
    // Initialize all standard categories as DENIED
    for (const category of this.validCategories) {
      list[category] = {
        state: PermissionState.DENIED,
        grantedAt: null,
        revokedAt: null
      };
    }

    try {
      const rows = getAll('SELECT * FROM permissions WHERE user_id = ?', [userId]);
      if (rows && rows.length > 0) {
        for (const row of rows) {
          if (this.validCategories.has(row.category)) {
            list[row.category] = {
              state: row.state,
              grantedAt: row.granted_at || null,
              revokedAt: row.revoked_at || null
            };
          }
        }
      }
    } catch {
      // fallback to default DENIED list
    }
    return list;
  }
}

module.exports = new PermissionService();
