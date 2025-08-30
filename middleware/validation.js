const Joi = require('joi');

// Validation schemas
const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10)
});

const searchSchema = Joi.object({
  search: Joi.string().trim().min(1).max(100).optional(),
  author: Joi.string().trim().min(1).max(50).optional(),
  status: Joi.string().valid('draft', 'published', 'archived').optional(),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')).optional(),
  sort_by: Joi.string().valid('created_at', 'updated_at', 'title', 'author').default('created_at'),
  sort_order: Joi.string().valid('asc', 'desc').default('desc')
});

const postSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  content: Joi.string().trim().min(1).max(10000).required(),
  status: Joi.string().valid('draft', 'published', 'archived').default('published')
});

const userSchema = Joi.object({
  username: Joi.string().trim().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

// Validation middleware functions
function validatePagination(req, res, next) {
  const { error, value } = paginationSchema.validate(req.query);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.details[0].message,
      field: error.details[0].path[0]
    });
  }
  
  req.validatedQuery = value;
  next();
}

function validateSearch(req, res, next) {
  const { error, value } = searchSchema.validate(req.query);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.details[0].message,
      field: error.details[0].path[0]
    });
  }
  
  req.validatedQuery = { ...req.validatedQuery, ...value };
  next();
}

function validatePost(req, res, next) {
  const { error, value } = postSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.details[0].message,
      field: error.details[0].path[0]
    });
  }
  
  req.validatedBody = value;
  next();
}

function validateUser(req, res, next) {
  const { error, value } = userSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.details[0].message,
      field: error.details[0].path[0]
    });
  }
  
  req.validatedBody = value;
  next();
}

// Sanitize and normalize query parameters
function sanitizeQueryParams(req, res, next) {
  const query = req.query;
  
  // Convert string numbers to actual numbers
  if (query.page) query.page = parseInt(query.page, 10);
  if (query.limit) query.limit = parseInt(query.limit, 10);
  
  // Normalize search terms
  if (query.search) {
    query.search = query.search.trim().toLowerCase();
  }
  
  // Normalize author filter
  if (query.author) {
    query.author = query.author.trim();
  }
  
  // Normalize sort parameters
  if (query.sort_by) {
    query.sort_by = query.sort_by.toLowerCase();
  }
  
  if (query.sort_order) {
    query.sort_order = query.sort_order.toLowerCase();
  }
  
  next();
}

module.exports = {
  validatePagination,
  validateSearch,
  validatePost,
  validateUser,
  sanitizeQueryParams
};
