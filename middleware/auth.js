const jwt = require('jsonwebtoken');
const { createUnauthorizedError } = require('./errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return next(createUnauthorizedError('Access token required'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(createUnauthorizedError('Token expired'));
    } else if (error.name === 'JsonWebTokenError') {
      return next(createUnauthorizedError('Invalid token'));
    } else {
      return next(createUnauthorizedError('Token verification failed'));
    }
  }
}

// Optional authentication - doesn't fail if no token
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
    } catch (error) {
      // Silently fail for optional auth
      req.user = null;
    }
  }

  next();
}

// Check if user is admin (for demo purposes, user ID 1 is admin)
function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(createUnauthorizedError('Authentication required'));
  }

  // For demo purposes, user ID 1 is considered admin
  if (req.user.userId !== 1) {
    return next(createUnauthorizedError('Admin access required'));
  }

  next();
}

// Check if user owns the resource or is admin
function requireOwnershipOrAdmin(req, res, next) {
  if (!req.user) {
    return next(createUnauthorizedError('Authentication required'));
  }

  const resourceUserId = parseInt(req.params.userId || req.params.id);
  
  // Admin can access any resource
  if (req.user.userId === 1) {
    return next();
  }

  // User can only access their own resources
  if (req.user.userId === resourceUserId) {
    return next();
  }

  return next(createUnauthorizedError('Access denied'));
}

// Rate limiting for authentication endpoints
function authRateLimit(req, res, next) {
  // Simple in-memory rate limiting for auth endpoints
  const clientIP = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const maxAttempts = 5;

  if (!req.app.locals.authAttempts) {
    req.app.locals.authAttempts = new Map();
  }

  const attempts = req.app.locals.authAttempts.get(clientIP) || [];
  const recentAttempts = attempts.filter(timestamp => now - timestamp < windowMs);

  if (recentAttempts.length >= maxAttempts) {
    return res.status(429).json({
      error: 'Too many authentication attempts',
      message: 'Please try again later',
      retryAfter: Math.ceil((recentAttempts[0] + windowMs - now) / 1000)
    });
  }

  // Add current attempt
  recentAttempts.push(now);
  req.app.locals.authAttempts.set(clientIP, recentAttempts);

  // Clean up old attempts
  setTimeout(() => {
    const attempts = req.app.locals.authAttempts.get(clientIP);
    if (attempts) {
      const filtered = attempts.filter(timestamp => now - timestamp < windowMs);
      if (filtered.length === 0) {
        req.app.locals.authAttempts.delete(clientIP);
      } else {
        req.app.locals.authAttempts.set(clientIP, filtered);
      }
    }
  }, windowMs);

  next();
}

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin,
  requireOwnershipOrAdmin,
  authRateLimit
};
