// Standardized error response utility
const createErrorResponse = (res, statusCode, message, errors = null, details = null) => {
  const response = {
    success: false,
    message: message,
    timestamp: new Date().toISOString()
  };

  // Add errors field if provided
  if (errors) {
    response.errors = errors;
  }

  // Add details field for debugging (only in development)
  if (details && process.env.NODE_ENV === 'development') {
    response.details = details;
  }

  return res.status(statusCode).json(response);
};

// Common error response helpers
const errorResponses = {
  // Validation errors (400)
  validationError: (res, errors, message = 'Validation failed') => 
    createErrorResponse(res, 400, message, errors),

  // Not found errors (404)
  notFound: (res, resource = 'Resource') => 
    createErrorResponse(res, 404, `${resource} not found`),

  // Unauthorized errors (401)
  unauthorized: (res, message = 'Authentication required') => 
    createErrorResponse(res, 401, message),

  // Forbidden errors (403)
  forbidden: (res, message = 'Access denied') => 
    createErrorResponse(res, 403, message),

  // Conflict errors (409)
  conflict: (res, message = 'Resource conflict') => 
    createErrorResponse(res, 409, message),

  // Server errors (500)
  serverError: (res, message = 'Internal server error', details = null) => 
    createErrorResponse(res, 500, message, null, details),

  // Bad request errors (400)
  badRequest: (res, message = 'Bad request') => 
    createErrorResponse(res, 400, message)
};

module.exports = {
  createErrorResponse,
  errorResponses
};
