function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Default error
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = null;

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    details = err.message;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  } else if (err.code === 'SQLITE_CONSTRAINT') {
    statusCode = 400;
    message = 'Database constraint violation';
    if (err.message.includes('UNIQUE')) {
      message = 'Resource already exists';
    }
  } else if (err.code === 'SQLITE_NOTFOUND') {
    statusCode = 404;
    message = 'Resource not found';
  } else if (err.status) {
    statusCode = err.status;
    message = err.message;
  } else if (err.message) {
    message = err.message;
  }

  // Handle database connection errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    statusCode = 503;
    message = 'Service temporarily unavailable';
  }

  // Handle rate limiting errors
  if (err.status === 429) {
    statusCode = 429;
    message = 'Too many requests';
  }

  // Send error response
  res.status(statusCode).json({
    error: {
      message,
      status: statusCode,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method,
      ...(details && { details })
    }
  });
}

// Custom error class for application errors
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.status = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Helper functions for common errors
function createNotFoundError(resource = 'Resource') {
  return new AppError(`${resource} not found`, 404);
}

function createBadRequestError(message = 'Bad request') {
  return new AppError(message, 400);
}

function createUnauthorizedError(message = 'Unauthorized') {
  return new AppError(message, 401);
}

function createForbiddenError(message = 'Forbidden') {
  return new AppError(message, 403);
}

function createConflictError(message = 'Conflict') {
  return new AppError(message, 409);
}

function createValidationError(message = 'Validation failed') {
  return new AppError(message, 400);
}

module.exports = {
  errorHandler,
  AppError,
  createNotFoundError,
  createBadRequestError,
  createUnauthorizedError,
  createForbiddenError,
  createConflictError,
  createValidationError
};
