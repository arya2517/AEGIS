const { success, error } = require('../utils/response');
const userService = require('../services/user.service');
const sessionService = require('../services/session.service');

const COOKIE_NAME = 'aegis_session';

function getCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeMs,
    path: '/'
  };
}

const register = async (req, res, next) => {
  try {
    const { fullName, email, username, password, confirmPassword } = req.body || {};

    if (password && confirmPassword && password !== confirmPassword) {
      return error(res, 'PASSWORD_MISMATCH', 'Passwords do not match', 400);
    }

    const user = await userService.register({ fullName, email, username, password });

    // Automatically create session and log in upon successful registration
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = req.ip || req.connection?.remoteAddress || '';
    const session = sessionService.createSession(user.id, userAgent, ipAddress, false);

    res.cookie(COOKIE_NAME, session.sessionId, getCookieOptions(session.maxAgeMs));

    return success(
      res,
      {
        user,
        session: {
          expiresAt: session.expiresAt
        }
      },
      201
    );
  } catch (err) {
    if (err.status) {
      return error(res, err.code || 'VALIDATION_ERROR', err.message, err.status);
    }
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { identifier, email, username, password, rememberMe } = req.body || {};
    const loginId = identifier || email || username;

    if (!loginId || !password) {
      return error(res, 'MISSING_CREDENTIALS', 'Email or username and password are required', 400);
    }

    const user = await userService.authenticate(loginId, password);

    // Invalidate prior session if present (session fixation prevention)
    if (req.sessionId) {
      sessionService.invalidateSession(req.sessionId);
    }

    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = req.ip || req.connection?.remoteAddress || '';
    const session = sessionService.createSession(user.id, userAgent, ipAddress, !!rememberMe);

    res.cookie(COOKIE_NAME, session.sessionId, getCookieOptions(session.maxAgeMs));

    return success(
      res,
      {
        user,
        session: {
          expiresAt: session.expiresAt
        }
      },
      200
    );
  } catch (err) {
    if (err.status) {
      return error(res, err.code || 'AUTH_ERROR', err.message, err.status);
    }
    return next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    if (req.sessionId) {
      sessionService.invalidateSession(req.sessionId);
    }

    res.clearCookie(COOKIE_NAME, { path: '/' });

    return success(res, { message: 'Logged out successfully' }, 200);
  } catch (err) {
    return next(err);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return error(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }

    const user = userService.getUserById(req.user.id);
    if (!user) {
      return error(res, 'USER_NOT_FOUND', 'User account not found', 404);
    }

    return success(
      res,
      {
        user,
        session: req.session ? { expiresAt: req.session.expires_at } : null
      },
      200
    );
  } catch (err) {
    return next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return error(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }

    const { displayName, language, timezone, preferences } = req.body || {};
    const updatedUser = userService.updateProfile(req.user.id, { displayName, language, timezone, preferences });

    return success(res, updatedUser, 200);
  } catch (err) {
    if (err.status) {
      return error(res, err.code || 'PROFILE_ERROR', err.message, err.status);
    }
    return next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return error(res, 'UNAUTHORIZED', 'Authentication required', 401);
    }

    const { currentPassword, newPassword, confirmPassword } = req.body || {};

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      return error(res, 'PASSWORD_MISMATCH', 'New passwords do not match', 400);
    }

    await userService.changePassword(req.user.id, currentPassword, newPassword);

    // Invalidate all other sessions for security
    if (req.sessionId) {
      // Keep only current session
      const currentSessionId = req.sessionId;
      sessionService.invalidateAllUserSessions(req.user.id);
      // Re-provision current session
      const userAgent = req.headers['user-agent'] || '';
      const ipAddress = req.ip || req.connection?.remoteAddress || '';
      const newSession = sessionService.createSession(req.user.id, userAgent, ipAddress, false);
      res.cookie(COOKIE_NAME, newSession.sessionId, getCookieOptions(newSession.maxAgeMs));
    }

    return success(res, { message: 'Password changed successfully' }, 200);
  } catch (err) {
    if (err.status) {
      return error(res, err.code || 'PASSWORD_ERROR', err.message, err.status);
    }
    return next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getCurrentUser,
  updateProfile,
  changePassword
};
