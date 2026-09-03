const success = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    request_id: res.req ? res.req.requestId : null
  });
};

const error = (res, code, message, statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    error: { code, message },
    request_id: res.req ? res.req.requestId : null
  });
};

module.exports = { success, error };
