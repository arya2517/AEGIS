const rateLimit = require('express-rate-limit');
const { error } = require('../utils/response');

const windowMs = process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000;
const max = process.env.RATE_LIMIT_MAX_REQUESTS || 100;

const rateLimiter = rateLimit({
  windowMs,
  max,
  handler: (req, res) => {
    error(res, 'RATE_LIMIT_EXCEEDED', 'Too many requests, please try again later.', 429);
  }
});

module.exports = rateLimiter;
