const { success, error } = require('../utils/response');
const userService = require('../services/user.service');
const sessionService = require('../services/session.service');
const crypto = require('crypto');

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

const googleStateCookie = 'aegis_google_oauth_state';
const googleCallbackPath = '/api/v1/auth/google/callback';

function getGoogleConfig() {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI || `http://localhost:${process.env.PORT || 3000}${googleCallbackPath}`,
    frontendUrl: (process.env.CORS_ORIGIN || 'http://localhost:5173').replace(/\/$/, '')
  };
}

function googleErrorRedirect(res, reason) {
  return res.redirect(`${getGoogleConfig().frontendUrl}/login?google_error=${encodeURIComponent(reason)}`);
}

const startGoogleLogin = (req, res) => {
  const config = getGoogleConfig();
  if (!config.clientId || !config.clientSecret) return googleErrorRedirect(res, 'not_configured');

  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(googleStateCookie, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
    path: googleCallbackPath
  });

  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  }).toString();
  return res.redirect(authorizationUrl.toString());
};

const googleCallback = async (req, res) => {
  const config = getGoogleConfig();
  const stateCookie = (req.headers.cookie || '').split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${googleStateCookie}=`))
    ?.slice(googleStateCookie.length + 1);
  res.clearCookie(googleStateCookie, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: googleCallbackPath
  });

  if (req.query.error) return googleErrorRedirect(res, 'cancelled');
  if (!config.clientId || !config.clientSecret) return googleErrorRedirect(res, 'not_configured');
  if (typeof req.query.code !== 'string' || typeof req.query.state !== 'string' || !stateCookie || req.query.state !== stateCookie) {
    return googleErrorRedirect(res, 'state_mismatch');
  }

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: req.query.code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code'
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!tokenResponse.ok) throw new Error('Google token exchange failed');
    const tokens = await tokenResponse.json();
    if (!tokens.access_token) throw new Error('Google did not return an access token');

    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      signal: AbortSignal.timeout(10000)
    });
    if (!profileResponse.ok) throw new Error('Google profile lookup failed');
    const profile = await profileResponse.json();
    if (profile.email_verified !== true) throw new Error('Google email is not verified');

    const user = await userService.findOrCreateGoogleUser({ email: profile.email, name: profile.name });
    const session = sessionService.createSession(
      user.id,
      req.headers['user-agent'] || '',
      req.ip || req.connection?.remoteAddress || '',
      false
    );
    res.cookie(COOKIE_NAME, session.sessionId, getCookieOptions(session.maxAgeMs));
    return res.redirect(`${config.frontendUrl}/`);
  } catch (err) {
    return googleErrorRedirect(res, err.code === 'ACCOUNT_INACTIVE' ? 'account_inactive' : 'failed');
  }
};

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
  startGoogleLogin,
  googleCallback,
  register,
  login,
  logout,
  getCurrentUser,
  updateProfile,
  changePassword
};
