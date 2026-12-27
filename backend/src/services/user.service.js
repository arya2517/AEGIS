const { generateId, run, getOne } = require('../database/helpers');
const { hashPassword, verifyPassword, validatePasswordStrength } = require('../utils/password');
const auditService = require('./audit.service');
const crypto = require('crypto');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_\-]{3,30}$/;

class UserService {
  /** Find an account by Google's verified email, or create a local account. */
  async findOrCreateGoogleUser({ email, name }) {
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      const err = new Error('Google did not provide a valid email address');
      err.status = 400; err.code = 'GOOGLE_EMAIL_INVALID';
      throw err;
    }

    const configuredOwnerEmail = (process.env.AEGIS_OWNER_EMAIL || '').trim().toLowerCase();
    const shouldBeOwner = !!configuredOwnerEmail && normalizedEmail === configuredOwnerEmail;
    const existing = getOne('SELECT id, status, role FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      if (existing.status !== 'active') {
        const err = new Error('This AEGIS account is inactive');
        err.status = 403; err.code = 'ACCOUNT_INACTIVE';
        throw err;
      }
      if (shouldBeOwner && existing.role !== 'owner') {
        run('UPDATE users SET role = \'owner\', updated_at = ? WHERE id = ?', [new Date().toISOString(), existing.id]);
        auditService.logAction({
          action: 'google_owner_bootstrap',
          module: 'auth',
          resourceType: 'user',
          resourceId: existing.id,
          result: 'success',
          userId: existing.id,
          metadata: { reason: 'configured_owner_email' }
        });
      }
      return this.getUserById(existing.id);
    }

    const localPart = normalizedEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
    let username = localPart.length >= 3 ? localPart : `google_${crypto.randomBytes(4).toString('hex')}`;
    if (getOne('SELECT id FROM users WHERE username = ?', [username])) {
      username = `${username.slice(0, 20)}_${crypto.randomBytes(3).toString('hex')}`;
    }

    try {
      const user = await this.register({
        fullName: typeof name === 'string' ? name : username,
        email: normalizedEmail,
        username,
        password: `Gg1!${crypto.randomBytes(32).toString('hex')}`
      });
      if (shouldBeOwner) {
        run('UPDATE users SET role = \'owner\', updated_at = ? WHERE id = ?', [new Date().toISOString(), user.id]);
        user.role = 'owner';
        auditService.logAction({
          action: 'google_owner_bootstrap',
          module: 'auth',
          resourceType: 'user',
          resourceId: user.id,
          result: 'success',
          userId: user.id,
          metadata: { reason: 'configured_owner_email' }
        });
      }
      return user;
    } catch (err) {
      const racedAccount = getOne('SELECT id, status FROM users WHERE email = ?', [normalizedEmail]);
      if (racedAccount?.status === 'active') return this.getUserById(racedAccount.id);
      throw err;
    }
  }

  /**
   * Register a new user account.
   * Enforces validation, hashing, unique constraints, and safe defaults (role: 'user').
   */
  async register({ fullName, email, username, password }) {
    if (!email || typeof email !== 'string') {
      const err = new Error('A valid email address is required');
      err.status = 400; err.code = 'INVALID_EMAIL';
      throw err;
    }
    if (!username || typeof username !== 'string') {
      const err = new Error('Username is required');
      err.status = 400; err.code = 'INVALID_USERNAME';
      throw err;
    }
    if (!password || typeof password !== 'string') {
      const err = new Error('Password is required');
      err.status = 400; err.code = 'INVALID_PASSWORD';
      throw err;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      const err = new Error('Invalid email address format');
      err.status = 400; err.code = 'INVALID_EMAIL';
      throw err;
    }

    if (!USERNAME_REGEX.test(normalizedUsername)) {
      const err = new Error('Username must be 3-30 characters long and contain only letters, numbers, hyphens, and underscores');
      err.status = 400; err.code = 'INVALID_USERNAME';
      throw err;
    }

    // Validate password complexity
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) {
      const err = new Error(passwordValidation.errors[0]);
      err.status = 400; err.code = 'WEAK_PASSWORD';
      err.errors = passwordValidation.errors;
      throw err;
    }

    // Check duplicate email or username
    const existingEmail = getOne('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existingEmail) {
      const err = new Error('An account with this email address or username already exists');
      err.status = 409; err.code = 'ACCOUNT_EXISTS';
      throw err;
    }

    const existingUsername = getOne('SELECT id FROM users WHERE username = ?', [normalizedUsername]);
    if (existingUsername) {
      const err = new Error('An account with this email address or username already exists');
      err.status = 409; err.code = 'ACCOUNT_EXISTS';
      throw err;
    }

    // Generate secure ID and hash password
    const userId = generateId();
    const profileId = generateId();
    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();

    // Insert user strictly with role 'user' (SEC-12: handle concurrent duplicate race conditions)
    try {
      run(
        `INSERT INTO users (id, username, email, password_hash, role, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'user', 'active', ?, ?)`,
        [userId, normalizedUsername, normalizedEmail, passwordHash, now, now]
      );
    } catch (dbErr) {
      if (
        dbErr.message &&
        (dbErr.message.includes('UNIQUE constraint') ||
         dbErr.message.includes('SQLITE_CONSTRAINT') ||
         dbErr.message.includes('constraint failed'))
      ) {
        const err = new Error('An account with this email address or username already exists');
        err.status = 409;
        err.code = 'ACCOUNT_EXISTS';
        throw err;
      }
      throw dbErr;
    }

    // Insert profile
    const displayName = fullName && typeof fullName === 'string' && fullName.trim()
      ? fullName.trim().substring(0, 100)
      : normalizedUsername;

    try {
      run(
        `INSERT INTO profiles (id, user_id, display_name, language, timezone, preferences, created_at, updated_at)
         VALUES (?, ?, ?, 'en', 'UTC', '{}', ?, ?)`,
        [profileId, userId, displayName, now, now]
      );
    } catch (dbErr) {
      if (
        dbErr.message &&
        (dbErr.message.includes('UNIQUE constraint') ||
         dbErr.message.includes('SQLITE_CONSTRAINT') ||
         dbErr.message.includes('constraint failed'))
      ) {
        const err = new Error('An account with this email address or username already exists');
        err.status = 409;
        err.code = 'ACCOUNT_EXISTS';
        throw err;
      }
      throw dbErr;
    }

    auditService.logAction({
      action: 'user_register',
      module: 'auth',
      resourceType: 'user',
      resourceId: userId,
      result: 'success',
      userId,
      metadata: { username: normalizedUsername, email: normalizedEmail }
    });

    return {
      id: userId,
      username: normalizedUsername,
      email: normalizedEmail,
      displayName,
      role: 'user',
      createdAt: now
    };
  }

  /**
   * Authenticate a user by email or username and password.
   * Generic error message prevents account enumeration.
   */
  async authenticate(identifier, password) {
    if (!identifier || !password || typeof identifier !== 'string' || typeof password !== 'string') {
      const err = new Error('Invalid email or password');
      err.status = 401; err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const norm = identifier.trim().toLowerCase();
    const user = getOne(
      'SELECT id, username, email, password_hash, role, status FROM users WHERE email = ? OR username = ?',
      [norm, norm]
    );

    if (!user || user.status !== 'active') {
      // Dummy verify to mitigate timing attacks
      await verifyPassword(password, 'scrypt$N=16384,r=8,p=1$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000');
      
      // SEC-09: Log failed login without storing raw credentials or accidental passwords in identifier field
      auditService.logAction({
        action: 'user_login_failed',
        module: 'auth',
        resourceType: 'user',
        resourceId: 'unknown',
        result: 'failure',
        userId: 'unauthenticated',
        metadata: { reason: 'authentication_failed', attempted_at: new Date().toISOString() }
      });

      const err = new Error('Invalid email or password');
      err.status = 401; err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    const isMatch = await verifyPassword(password, user.password_hash);
    if (!isMatch) {
      // SEC-09: Log failed login without storing raw credentials or accidental passwords in identifier field
      auditService.logAction({
        action: 'user_login_failed',
        module: 'auth',
        resourceType: 'user',
        resourceId: user.id,
        result: 'failure',
        userId: user.id,
        metadata: { reason: 'authentication_failed', attempted_at: new Date().toISOString() }
      });
      const err = new Error('Invalid email or password');
      err.status = 401; err.code = 'INVALID_CREDENTIALS';
      throw err;
    }

    // Get profile
    const profile = getOne('SELECT display_name, language, timezone, preferences FROM profiles WHERE user_id = ?', [user.id]) || {};

    auditService.logAction({
      action: 'user_login',
      module: 'auth',
      resourceType: 'user',
      resourceId: user.id,
      result: 'success',
      userId: user.id,
      metadata: { username: user.username }
    });

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      displayName: profile.display_name || user.username,
      language: profile.language || 'en',
      timezone: profile.timezone || 'UTC',
      preferences: (() => {
        try { return JSON.parse(profile.preferences); } catch { return {}; }
      })()
    };
  }

  /**
   * Get safe user details by ID.
   */
  getUserById(userId) {
    if (!userId) return null;
    const user = getOne(
      `SELECT u.id, u.username, u.email, u.role, u.status, u.created_at,
              p.display_name, p.language, p.timezone, p.preferences
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.id = ?`,
      [userId]
    );
    if (!user) return null;

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      displayName: user.display_name || user.username,
      language: user.language || 'en',
      timezone: user.timezone || 'UTC',
      preferences: (() => {
        try { return JSON.parse(user.preferences); } catch { return {}; }
      })(),
      createdAt: user.created_at
    };
  }

  /**
   * Update profile fields (display_name, language, timezone, preferences).
   * Explicitly prevents modification of id, user_id, or role.
   */
  updateProfile(userId, { displayName, language, timezone, preferences }) {
    if (!userId) throw new Error('userId is required');

    const profile = getOne('SELECT id FROM profiles WHERE user_id = ?', [userId]);
    const now = new Date().toISOString();

    if (!profile) {
      const newProfileId = generateId();
      run(
        `INSERT INTO profiles (id, user_id, display_name, language, timezone, preferences, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newProfileId,
          userId,
          displayName || '',
          language || 'en',
          timezone || 'UTC',
          preferences ? JSON.stringify(preferences) : '{}',
          now,
          now
        ]
      );
    } else {
      let sql = 'UPDATE profiles SET updated_at = ?';
      const params = [now];
      if (displayName !== undefined) { sql += ', display_name = ?'; params.push(String(displayName).trim().substring(0, 100)); }
      if (language !== undefined) { sql += ', language = ?'; params.push(String(language).trim().substring(0, 10)); }
      if (timezone !== undefined) { sql += ', timezone = ?'; params.push(String(timezone).trim().substring(0, 50)); }
      if (preferences !== undefined) {
        sql += ', preferences = ?';
        params.push(typeof preferences === 'object' ? JSON.stringify(preferences) : String(preferences));
      }
      sql += ' WHERE user_id = ?';
      params.push(userId);
      run(sql, params);
    }

    return this.getUserById(userId);
  }

  /**
   * Change a user password after verifying current password.
   */
  async changePassword(userId, currentPassword, newPassword) {
    if (!userId || !currentPassword || !newPassword) {
      const err = new Error('Current password and new password are required');
      err.status = 400; err.code = 'MISSING_FIELDS';
      throw err;
    }

    const user = getOne('SELECT password_hash FROM users WHERE id = ?', [userId]);
    if (!user) {
      const err = new Error('User not found');
      err.status = 404; err.code = 'NOT_FOUND';
      throw err;
    }

    const isMatch = await verifyPassword(currentPassword, user.password_hash);
    if (!isMatch) {
      const err = new Error('Current password does not match');
      err.status = 401; err.code = 'INVALID_PASSWORD';
      throw err;
    }

    const validation = validatePasswordStrength(newPassword);
    if (!validation.valid) {
      const err = new Error(validation.errors[0]);
      err.status = 400; err.code = 'WEAK_PASSWORD';
      err.errors = validation.errors;
      throw err;
    }

    const newHash = await hashPassword(newPassword);
    const now = new Date().toISOString();
    run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [newHash, now, userId]);

    auditService.logAction({
      action: 'user_password_change',
      module: 'auth',
      resourceType: 'user',
      resourceId: userId,
      result: 'success',
      userId
    });

    return true;
  }
}

module.exports = new UserService();
