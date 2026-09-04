const { error } = require('../utils/response');

/**
 * Simple API key authentication.
 * If AEGIS_API_KEY is set in .env, all /api/v1/ requests must include:
 *   - Header: Authorization: Bearer <key>
 *   - OR query param: ?api_key=<key>
 * 
 * If AEGIS_API_KEY is NOT set, all requests are allowed (dev mode).
 */
const auth = (req, res, next) => {
  const requiredKey = process.env.AEGIS_API_KEY;
  
  // No key configured = open access (development)
  if (!requiredKey) {
    return next();
  }

  // Extract key from Authorization header or query param
  const authHeader = req.headers.authorization;
  let providedKey = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    providedKey = authHeader.slice(7);
  } else if (req.query.api_key) {
    providedKey = req.query.api_key;
  }

  if (!providedKey || providedKey !== requiredKey) {
    return error(res, 'UNAUTHORIZED', 'Invalid or missing API key', 401);
  }

  next();
};

module.exports = auth;
