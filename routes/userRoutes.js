const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changePassword,
  getAllUsers,
  deleteUser
} = require('../controllers/userController');
const {
  validateUser
} = require('../middleware/validation');
const { 
  authenticateToken, 
  requireAdmin, 
  requireOwnershipOrAdmin,
  authRateLimit 
} = require('../middleware/auth');

// POST /api/users/register - User registration
router.post('/register',
  authRateLimit,
  validateUser,
  registerUser
);

// POST /api/users/login - User login
router.post('/login',
  authRateLimit,
  loginUser
);

// GET /api/users/profile - Get current user profile
router.get('/profile',
  authenticateToken,
  getUserProfile
);

// PUT /api/users/profile - Update current user profile
router.put('/profile',
  authenticateToken,
  validateUser,
  updateUserProfile
);

// PUT /api/users/change-password - Change password
router.put('/change-password',
  authenticateToken,
  changePassword
);

// GET /api/users - Get all users (admin only)
router.get('/',
  authenticateToken,
  requireAdmin,
  getAllUsers
);

// GET /api/users/:id - Get user by ID
router.get('/:id',
  authenticateToken,
  requireOwnershipOrAdmin,
  getUserProfile
);

// PUT /api/users/:id - Update user by ID (admin or owner)
router.put('/:id',
  authenticateToken,
  requireOwnershipOrAdmin,
  validateUser,
  updateUserProfile
);

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id',
  authenticateToken,
  requireAdmin,
  deleteUser
);

module.exports = router;
