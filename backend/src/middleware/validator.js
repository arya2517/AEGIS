const { error } = require('../utils/response');

const validateChatMessage = (req, res, next) => {
  const { message } = req.body || {};
  if (!message || typeof message !== 'string' || message.trim() === '') {
    return error(res, 'VALIDATION_ERROR', 'Message is required and must be a non-empty string.', 400);
  }
  if (message.length > 10000) {
    return error(res, 'VALIDATION_ERROR', 'Message exceeds maximum length of 10000 characters.', 400);
  }
  next();
};

module.exports = { validateChatMessage };
