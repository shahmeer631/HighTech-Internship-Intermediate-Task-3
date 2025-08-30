const { getDatabase } = require('../config/database');
const { getCache, setCache, deleteCache, generateCacheKey } = require('../config/cache');
const { createNotFoundError, createBadRequestError } = require('../middleware/errorHandler');
const moment = require('moment');

// Get all posts with pagination, search, sorting, and filtering
async function getPosts(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      author,
      status,
      start_date,
      end_date,
      sort_by = 'created_at',
      sort_order = 'desc'
    } = req.validatedQuery;

    const offset = (page - 1) * limit;
    
    // Generate cache key
    const cacheKey = generateCacheKey('posts', {
      page,
      limit,
      search,
      author,
      status,
      start_date,
      end_date,
      sort_by,
      sort_order
    });

    // Try to get from cache first
    const cachedResult = await getCache(cacheKey);
    if (cachedResult) {
      return res.status(200).json({
        success: true,
        data: cachedResult.posts,
        pagination: cachedResult.pagination,
        filters: cachedResult.filters,
        cached: true
      });
    }

    const db = getDatabase();
    
    // Build WHERE clause
    let whereConditions = ['1=1'];
    let queryParams = [];
    
    if (search) {
      whereConditions.push('(LOWER(p.title) LIKE ? OR LOWER(p.content) LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }
    
    if (author) {
      whereConditions.push('u.username LIKE ?');
      queryParams.push(`%${author}%`);
    }
    
    if (status) {
      whereConditions.push('p.status = ?');
      queryParams.push(status);
    }
    
    if (start_date) {
      whereConditions.push('p.created_at >= ?');
      queryParams.push(start_date);
    }
    
    if (end_date) {
      whereConditions.push('p.created_at <= ?');
      queryParams.push(end_date);
    }

    const whereClause = whereConditions.join(' AND ');
    
    // Build ORDER BY clause
    let orderBy = 'p.created_at DESC';
    if (sort_by === 'title') {
      orderBy = `p.title ${sort_order.toUpperCase()}`;
    } else if (sort_by === 'updated_at') {
      orderBy = `p.updated_at ${sort_order.toUpperCase()}`;
    } else if (sort_by === 'author') {
      orderBy = `u.username ${sort_order.toUpperCase()}`;
    } else {
      orderBy = `p.created_at ${sort_order.toUpperCase()}`;
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE ${whereClause}
    `;
    
    const totalCount = await new Promise((resolve, reject) => {
      db.get(countQuery, queryParams, (err, row) => {
        if (err) reject(err);
        else resolve(row.total);
      });
    });

    // Get posts with pagination
    const postsQuery = `
      SELECT 
        p.id,
        p.title,
        p.content,
        p.status,
        p.created_at,
        p.updated_at,
        u.id as author_id,
        u.username as author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;
    
    const posts = await new Promise((resolve, reject) => {
      db.all(postsQuery, [...queryParams, limit, offset], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    const pagination = {
      current_page: page,
      total_pages: totalPages,
      total_posts: totalCount,
      limit,
      has_next_page: hasNextPage,
      has_prev_page: hasPrevPage,
      next_page: hasNextPage ? page + 1 : null,
      prev_page: hasPrevPage ? page - 1 : null
    };

    const filters = {
      search: search || null,
      author: author || null,
      status: status || null,
      start_date: start_date || null,
      end_date: end_date || null,
      sort_by,
      sort_order
    };

    const result = {
      posts,
      pagination,
      filters
    };

    // Cache the result
    await setCache(cacheKey, result);

    res.status(200).json({
      success: true,
      data: posts,
      pagination,
      filters,
      cached: false
    });

  } catch (error) {
    next(error);
  }
}

// Get a single post by ID
async function getPostById(req, res, next) {
  try {
    const { id } = req.params;
    
    // Try cache first
    const cacheKey = generateCacheKey('post', { id });
    const cachedPost = await getCache(cacheKey);
    
    if (cachedPost) {
      return res.status(200).json({
        success: true,
        data: cachedPost,
        cached: true
      });
    }

    const db = getDatabase();
    const query = `
      SELECT 
        p.id,
        p.title,
        p.content,
        p.status,
        p.created_at,
        p.updated_at,
        u.id as author_id,
        u.username as author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.id = ?
    `;

    const post = await new Promise((resolve, reject) => {
      db.get(query, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!post) {
      throw createNotFoundError('Post');
    }

    // Cache the post
    await setCache(cacheKey, post);

    res.status(200).json({
      success: true,
      data: post,
      cached: false
    });

  } catch (error) {
    next(error);
  }
}

// Create a new post
async function createPost(req, res, next) {
  try {
    const { title, content, status = 'published' } = req.validatedBody;
    const authorId = req.user?.id || 1; // Default to admin user for demo

    const db = getDatabase();
    const query = `
      INSERT INTO posts (title, content, author_id, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
    `;

    const result = await new Promise((resolve, reject) => {
      db.run(query, [title, content, authorId, status], function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID });
      });
    });

    // Clear relevant caches
    await deleteCache('posts:*');

    // Get the created post
    const newPost = await getPostById({ params: { id: result.id } }, res, next);
    
    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: { id: result.id, title, content, status, author_id: authorId }
    });

  } catch (error) {
    next(error);
  }
}

// Update a post
async function updatePost(req, res, next) {
  try {
    const { id } = req.params;
    const { title, content, status } = req.validatedBody;

    const db = getDatabase();
    
    // Check if post exists
    const existingPost = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM posts WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!existingPost) {
      throw createNotFoundError('Post');
    }

    // Update post
    const updateQuery = `
      UPDATE posts 
      SET title = ?, content = ?, status = ?, updated_at = datetime('now')
      WHERE id = ?
    `;

    await new Promise((resolve, reject) => {
      db.run(updateQuery, [title, content, status, id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Clear relevant caches
    await deleteCache('posts:*');
    await deleteCache(`post:${id}`);

    res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      data: { id, title, content, status }
    });

  } catch (error) {
    next(error);
  }
}

// Delete a post
async function deletePost(req, res, next) {
  try {
    const { id } = req.params;

    const db = getDatabase();
    
    // Check if post exists
    const existingPost = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM posts WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!existingPost) {
      throw createNotFoundError('Post');
    }

    // Delete post
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM posts WHERE id = ?', [id], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Clear relevant caches
    await deleteCache('posts:*');
    await deleteCache(`post:${id}`);

    res.status(200).json({
      success: true,
      message: 'Post deleted successfully'
    });

  } catch (error) {
    next(error);
  }
}

// Get post statistics
async function getPostStats(req, res, next) {
  try {
    const cacheKey = 'post_stats';
    const cachedStats = await getCache(cacheKey);
    
    if (cachedStats) {
      return res.status(200).json({
        success: true,
        data: cachedStats,
        cached: true
      });
    }

    const db = getDatabase();
    
    const statsQuery = `
      SELECT 
        COUNT(*) as total_posts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published_posts,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_posts,
        COUNT(CASE WHEN status = 'archived' THEN 1 END) as archived_posts,
        COUNT(DISTINCT author_id) as total_authors,
        MIN(created_at) as oldest_post_date,
        MAX(created_at) as newest_post_date
      FROM posts
    `;

    const stats = await new Promise((resolve, reject) => {
      db.get(statsQuery, [], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    // Cache stats for 10 minutes
    await setCache(cacheKey, stats, 600);

    res.status(200).json({
      success: true,
      data: stats,
      cached: false
    });

  } catch (error) {
    next(error);
  }
}

// Search posts with advanced filters
async function searchPosts(req, res, next) {
  try {
    const {
      q,
      page = 1,
      limit = 10,
      category,
      tags,
      date_range
    } = req.query;

    if (!q) {
      throw createBadRequestError('Search query is required');
    }

    const offset = (page - 1) * limit;
    
    // Generate cache key
    const cacheKey = generateCacheKey('search', {
      q,
      page,
      limit,
      category,
      tags,
      date_range
    });

    // Try cache first
    const cachedResult = await getCache(cacheKey);
    if (cachedResult) {
      return res.status(200).json({
        success: true,
        data: cachedResult.posts,
        pagination: cachedResult.pagination,
        query: q,
        cached: true
      });
    }

    const db = getDatabase();
    
    // Build search query with full-text search capabilities
    let whereConditions = ['1=1'];
    let queryParams = [];
    
    // Full-text search in title and content
    whereConditions.push('(LOWER(p.title) LIKE ? OR LOWER(p.content) LIKE ?)');
    queryParams.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
    
    // Additional filters
    if (category) {
      whereConditions.push('p.category = ?');
      queryParams.push(category);
    }
    
    if (date_range) {
      const [start, end] = date_range.split('to');
      if (start) {
        whereConditions.push('p.created_at >= ?');
        queryParams.push(start.trim());
      }
      if (end) {
        whereConditions.push('p.created_at <= ?');
        queryParams.push(end.trim());
      }
    }

    const whereClause = whereConditions.join(' AND ');
    
    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE ${whereClause}
    `;
    
    const totalCount = await new Promise((resolve, reject) => {
      db.get(countQuery, queryParams, (err, row) => {
        if (err) reject(err);
        else resolve(row.total);
      });
    });

    // Get search results
    const searchQuery = `
      SELECT 
        p.id,
        p.title,
        p.content,
        p.status,
        p.created_at,
        p.updated_at,
        u.id as author_id,
        u.username as author_name
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE ${whereClause}
      ORDER BY 
        CASE 
          WHEN LOWER(p.title) LIKE ? THEN 1
          WHEN LOWER(p.content) LIKE ? THEN 2
          ELSE 3
        END,
        p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const posts = await new Promise((resolve, reject) => {
      db.all(searchQuery, [...queryParams, `%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`, limit, offset], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    // Calculate pagination
    const totalPages = Math.ceil(totalCount / limit);
    
    const pagination = {
      current_page: page,
      total_pages: totalPages,
      total_results: totalCount,
      limit,
      has_next_page: page < totalPages,
      has_prev_page: page > 1
    };

    const result = {
      posts,
      pagination,
      query: q
    };

    // Cache search results for 5 minutes
    await setCache(cacheKey, result, 300);

    res.status(200).json({
      success: true,
      data: posts,
      pagination,
      query: q,
      cached: false
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  getPostStats,
  searchPosts
};
