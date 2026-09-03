const logger = require('../utils/logger');
const { error } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  logger.error(err.message, { stack: err.stack, requestId: req.requestId });
  
  const responseError = {
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected error occurred'
    },
    request_id: req.requestId
  };

  if (process.env.NODE_ENV !== 'production') {
    responseError.error.debug = err.stack;
  }

  res.status(err.status || 500).json(responseError);
};

module.exports = errorHandler;
