const { getDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createNotFoundError, createBadRequestError, createConflictError } = require('../middleware/errorHandler');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// User registration
async function registerUser(req, res, next) {
  try {
    const { username, email, password } = req.validatedBody;

    const db = getDatabase();
    
    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUser) {
      throw createConflictError('Username or email already exists');
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const query = `
      INSERT INTO users (username, email, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, datetime('now'), datetime('now'))
    `;

    const result = await new Promise((resolve, reject) => {
      db.run(query, [username, email, passwordHash], function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      });
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: result.id, username, email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        id: result.id,
        username,
        email,
        token
      }
    });

  } catch (error) {
    next(error);
  }
}

// User login
async function loginUser(req, res, next) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw createBadRequestError('Username and password are required');
    }

    const db = getDatabase();
    
    // Find user
    const user = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ?',
        [username, username],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!user) {
      throw createBadRequestError('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw createBadRequestError('Invalid credentials');
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        token
      }
    });

  } catch (error) {
    next(error);
  }
}

// Get user profile
async function getUserProfile(req, res, next) {
  try {
    const userId = req.user?.userId || req.params.id;

    if (!userId) {
      throw createBadRequestError('User ID is required');
    }

    const db = getDatabase();
    const query = `
      SELECT id, username, email, created_at, updated_at
      FROM users
      WHERE id = ?
    `;

    const user = await new Promise((resolve, reject) => {
      db.get(query, [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!user) {
      throw createNotFoundError('User');
    }

    res.status(200).json({
      success: true,
      data: user
    });

  } catch (error) {
    next(error);
  }
}

// Update user profile
async function updateUserProfile(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { username, email } = req.body;

    if (!userId) {
      throw createBadRequestError('User ID is required');
    }

    const db = getDatabase();
    
    // Check if user exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE id = ?', [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!existingUser) {
      throw createNotFoundError('User');
    }

    // Check if new username/email already exists
    if (username || email) {
      const checkQuery = username && email 
        ? 'SELECT id FROM users WHERE (username = ? OR email = ?) AND id != ?'
        : username 
          ? 'SELECT id FROM users WHERE username = ? AND id != ?'
          : 'SELECT id FROM users WHERE email = ? AND id != ?';
      
      const checkParams = username && email 
        ? [username, email, userId]
        : username 
          ? [username, userId]
          : [email, userId];

      const duplicateUser = await new Promise((resolve, reject) => {
        db.get(checkQuery, checkParams, (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      if (duplicateUser) {
        throw createConflictError('Username or email already exists');
      }
    }

    // Update user
    const updateFields = [];
    const updateParams = [];
    
    if (username) {
      updateFields.push('username = ?');
      updateParams.push(username);
    }
    
    if (email) {
      updateFields.push('email = ?');
      updateParams.push(email);
    }
    
    updateFields.push('updated_at = datetime("now")');
    updateParams.push(userId);

    const updateQuery = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;

    await new Promise((resolve, reject) => {
      db.run(updateQuery, updateParams, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully'
    });

  } catch (error) {
    next(error);
  }
}

// Change password
async function changePassword(req, res, next) {
  try {
    const userId = req.user?.userId;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      throw createBadRequestError('User ID is required');
    }

    if (!currentPassword || !newPassword) {
      throw createBadRequestError('Current password and new password are required');
    }

    const db = getDatabase();
    
    // Get current user with password
    const user = await new Promise((resolve, reject) => {
      db.get('SELECT password_hash FROM users WHERE id = ?', [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!user) {
      throw createNotFoundError('User');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValidPassword) {
      throw createBadRequestError('Current password is incorrect');
    }

    // Hash new password
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?',
        [newPasswordHash, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    next(error);
  }
}

// Get all users (admin only)
async function getAllUsers(req, res, next) {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const db = getDatabase();
    
    // Get total count
    const countQuery = 'SELECT COUNT(*) as total FROM users';
    const totalCount = await new Promise((resolve, reject) => {
      db.get(countQuery, [], (err, row) => {
        if (err) reject(err);
        else resolve(row.total);
      });
    });

    // Get users with pagination
    const usersQuery = `
      SELECT id, username, email, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    const users = await new Promise((resolve, reject) => {
      db.all(usersQuery, [limit, offset], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);

    const pagination = {
      current_page: page,
      total_pages: totalPages,
      total_users: totalCount,
      limit,
      has_next_page: page < totalPages,
      has_prev_page: page > 1
    };

    res.status(200).json({
      success: true,
      data: users,
      pagination
    });

  } catch (error) {
    next(error);
  }
}

// Delete user (admin only)
async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    const db = getDatabase();
    
    // Check if user exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!existingUser) {
      throw createNotFoundError('User');
    }

    // Check if user has posts
    const userPosts = await new Promise((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM posts WHERE author_id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });

    if (userPosts > 0) {
      throw createBadRequestError('Cannot delete user with existing posts');
    }

    // Delete user
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM users WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  changePassword,
  getAllUsers,
  deleteUser
};
