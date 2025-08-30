# 🚀 Enhanced Blog API with Pagination, Search, and Caching

A comprehensive Node.js/Express blog API featuring advanced pagination, search functionality, sorting, filtering, and intelligent caching for optimal performance.

## ✨ Features

### 🔍 Core Functionality
- **Pagination**: Efficient data retrieval with configurable page sizes
- **Search**: Full-text search across post titles and content
- **Sorting**: Multiple sorting options (newest/oldest first, title, author)
- **Filtering**: Filter by author, status, date range
- **Caching**: Redis-based caching with in-memory fallback
- **Authentication**: JWT-based user authentication and authorization

### 🛡️ Security & Performance
- **Rate Limiting**: Protection against abuse
- **Input Validation**: Comprehensive request validation using Joi
- **SQL Injection Protection**: Prepared statements and parameterized queries
- **Compression**: Response compression for better performance
- **Helmet**: Security headers and protection

### 📊 Advanced Features
- **Statistics**: Post analytics and metrics
- **Advanced Search**: Multi-criteria search with relevance scoring
- **Cache Management**: Intelligent cache invalidation
- **Error Handling**: Comprehensive error handling with proper HTTP status codes

## 🏗️ Architecture

```
├── config/          # Database and cache configuration
├── controllers/     # Business logic and data handling
├── middleware/      # Authentication, validation, and error handling
├── routes/          # API endpoint definitions
├── data/            # SQLite database files
├── server.js        # Main application entry point
└── package.json     # Dependencies and scripts
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Redis (optional, falls back to in-memory cache)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd enhanced-blog-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup** (optional)
   ```bash
   # Create .env file
   cp .env.example .env
   
   # Configure environment variables
   JWT_SECRET=your-super-secret-key
   REDIS_URL=redis://localhost:6379
   PORT=3000
   ```

4. **Start the server**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Verify installation**
   ```bash
   curl http://localhost:3000/health
   ```

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### 🔍 Posts Endpoints

#### Get All Posts with Pagination & Search
```http
GET /api/posts?page=1&limit=10&search=nodejs&sort_by=created_at&sort_order=desc
```

**Query Parameters:**
- `page` (default: 1): Page number
- `limit` (default: 10, max: 100): Posts per page
- `search`: Search term for title/content
- `author`: Filter by author username
- `status`: Filter by post status (draft/published/archived)
- `start_date`: Filter posts created after this date
- `end_date`: Filter posts created before this date
- `sort_by`: Sort field (created_at, updated_at, title, author)
- `sort_order`: Sort direction (asc, desc)

**Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_posts": 50,
    "limit": 10,
    "has_next_page": true,
    "has_prev_page": false,
    "next_page": 2,
    "prev_page": null
  },
  "filters": {
    "search": "nodejs",
    "author": null,
    "status": null,
    "start_date": null,
    "end_date": null,
    "sort_by": "created_at",
    "sort_order": "desc"
  },
  "cached": false
}
```

#### Advanced Search
```http
GET /api/posts/search?q=javascript&page=1&limit=5&date_range=2024-01-01to2024-12-31
```

#### Get Single Post
```http
GET /api/posts/1
```

#### Create Post
```http
POST /api/posts
Authorization: Bearer <token>

{
  "title": "My New Post",
  "content": "Post content here...",
  "status": "published"
}
```

#### Update Post
```http
PUT /api/posts/1
Authorization: Bearer <token>

{
  "title": "Updated Title",
  "content": "Updated content...",
  "status": "published"
}
```

#### Delete Post
```http
DELETE /api/posts/1
Authorization: Bearer <token>
```

#### Get Post Statistics
```http
GET /api/posts/stats
```

### 👤 User Endpoints

#### User Registration
```http
POST /api/users/register

{
  "username": "newuser",
  "email": "user@example.com",
  "password": "securepassword"
}
```

#### User Login
```http
POST /api/users/login

{
  "username": "newuser",
  "password": "securepassword"
}
```

#### Get Profile
```http
GET /api/users/profile
Authorization: Bearer <token>
```

#### Update Profile
```http
PUT /api/users/profile
Authorization: Bearer <token>

{
  "username": "updatedusername",
  "email": "newemail@example.com"
}
```

#### Change Password
```http
PUT /api/users/change-password
Authorization: Bearer <token>

{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword"
}
```

## 🧪 Testing Examples

### Using cURL

#### Get posts with pagination
```bash
curl "http://localhost:3000/api/posts?page=1&limit=5&sort_by=created_at&sort_order=desc"
```

#### Search posts
```bash
curl "http://localhost:3000/api/posts?search=nodejs&author=admin&status=published"
```

#### Create a post (requires authentication)
```bash
curl -X POST "http://localhost:3000/api/posts" \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Post",
    "content": "This is a test post content.",
    "status": "published"
  }'
```

#### User registration
```bash
curl -X POST "http://localhost:3000/api/users/register" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Using Postman

1. **Import the Postman collection** (see `postman_collection.json`)
2. **Set environment variables** for base URL and tokens
3. **Test all endpoints** with the provided examples

## 🔧 Configuration

### Database
- **SQLite**: Default database for development
- **Indexes**: Optimized for search and filtering
- **Sample Data**: Automatically populated on first run

### Caching
- **Redis**: Primary cache (if available)
- **Memory Cache**: Fallback cache for development
- **TTL**: Configurable cache expiration
- **Smart Invalidation**: Automatic cache clearing on data changes

### Security
- **JWT**: Token-based authentication
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Input Sanitization**: Protection against injection attacks
- **CORS**: Configurable cross-origin requests

## 📊 Performance Features

### Caching Strategy
- **Query Results**: Cache paginated results for 5 minutes
- **Individual Posts**: Cache single posts for 5 minutes
- **Statistics**: Cache stats for 10 minutes
- **Search Results**: Cache search queries for 5 minutes

### Database Optimization
- **Indexes**: On title, content, author_id, created_at, status
- **Prepared Statements**: SQL injection protection
- **Efficient Queries**: Optimized JOINs and WHERE clauses

### Response Optimization
- **Compression**: Gzip compression for large responses
- **Pagination**: Limit data transfer with configurable page sizes
- **Selective Fields**: Return only necessary data

## 🚀 Deployment

### Local Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Variables
```bash
PORT=3000
JWT_SECRET=your-super-secret-key
REDIS_URL=redis://your-redis-host:6379
NODE_ENV=production
```

### Docker (Optional)
```bash
docker build -t blog-api .
docker run -p 3000:3000 blog-api
```

## 🔍 Monitoring & Health

### Health Check
```http
GET /health
```

### Response Headers
- `X-Response-Time`: Response time in milliseconds
- `X-Cache-Status`: Cache hit/miss information
- `X-RateLimit-Remaining`: Remaining rate limit requests

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure the `data/` directory exists
   - Check file permissions

2. **Redis Connection Failed**
   - Redis will fall back to in-memory cache
   - Check Redis server status

3. **Port Already in Use**
   - Change PORT in environment variables
   - Kill existing process on port 3000

4. **JWT Token Expired**
   - Re-authenticate to get new token
   - Check JWT_SECRET configuration

### Logs
- Server logs show startup information
- Error logs include stack traces
- Cache status is logged

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Express.js team for the excellent framework
- SQLite for lightweight database solution
- Redis for high-performance caching
- Joi for robust validation

---

**Happy Coding! 🎉**

For questions or support, please open an issue in the repository.
"# HighTech-Internship-Intermediate-Task-3" 
