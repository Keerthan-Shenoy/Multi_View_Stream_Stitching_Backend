/**
 * Send success response
 */
function sendSuccess(res, data = null, message = null, statusCode = 200) {
  const response = {
    success: true,
  };
  
  if (message) response.message = message;
  if (data !== null) response.data = data;
  if (Array.isArray(data)) response.count = data.length;
  
  return res.status(statusCode).json(response);
}

/**
 * Send error response
 */
function sendError(res, error, statusCode = 500) {
  const response = {
    success: false,
    error: error.message || error || 'Internal Server Error',
  };
  
  if (error.details) response.details = error.details;
  if (process.env.NODE_ENV !== 'production' && error.stack) {
    response.stack = error.stack;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Send validation error response
 */
function sendValidationError(res, details) {
  return res.status(400).json({
    success: false,
    error: 'Validation Error',
    details,
  });
}

/**
 * Send not found response
 */
function sendNotFound(res, resource = 'Resource') {
  return res.status(404).json({
    success: false,
    error: `${resource} not found`,
  });
}

module.exports = {
  sendSuccess,
  sendError,
  sendValidationError,
  sendNotFound,
};
