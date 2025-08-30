const express = require('express');
const router = express.Router();
const {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  getPostStats,
  searchPosts
} = require('../controllers/postController');
const {
  validatePagination,
  validateSearch,
  validatePost,
  sanitizeQueryParams
} = require('../middleware/validation');
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/auth');

// Apply sanitization to all routes
router.use(sanitizeQueryParams);

// GET /api/posts - Get all posts with pagination, search, sorting, and filtering
router.get('/', 
  validatePagination,
  validateSearch,
  optionalAuth,
  getPosts
);

// GET /api/posts/search - Advanced search endpoint
router.get('/search',
  optionalAuth,
  searchPosts
);

// GET /api/posts/stats - Get post statistics
router.get('/stats',
  optionalAuth,
  getPostStats
);

// GET /api/posts/:id - Get a single post by ID
router.get('/:id',
  optionalAuth,
  getPostById
);

// POST /api/posts - Create a new post
router.post('/',
  authenticateToken,
  validatePost,
  createPost
);

// PUT /api/posts/:id - Update a post
router.put('/:id',
  authenticateToken,
  validatePost,
  updatePost
);

// DELETE /api/posts/:id - Delete a post
router.delete('/:id',
  authenticateToken,
  requireAdmin,
  deletePost
);

module.exports = router;
