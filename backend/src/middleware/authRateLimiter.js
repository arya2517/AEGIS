const rateLimit = require('express-rate-limit');
const { error } = require('../utils/response');

const isTest = process.env.NODE_ENV === 'test';

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isTest ? 1000 : 20, // 20 attempts per 15 min in prod/dev
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    error(res, 'AUTH_RATE_LIMIT_EXCEEDED', 'Too many authentication attempts. Please try again in 15 minutes.', 429);
  }
});

module.exports = authRateLimiter;
