const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '../data/blog.db');
const db = new sqlite3.Database(dbPath);

function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Create posts table
      db.run(`
        CREATE TABLE IF NOT EXISTS posts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          author_id INTEGER NOT NULL,
          status TEXT DEFAULT 'published' CHECK(status IN ('draft', 'published', 'archived')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (author_id) REFERENCES users (id)
        )
      `);

      // Create indexes for better performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_posts_title ON posts(title)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_posts_content ON posts(content)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status)`);

      // Insert sample data if tables are empty
      db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (row.count === 0) {
          insertSampleData();
        }
        resolve();
      });
    });
  });
}

function insertSampleData() {
  // Insert sample user
  const sampleUser = {
    username: 'admin',
    email: 'admin@blog.com',
    password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' // password
  };

  db.run(
    'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
    [sampleUser.username, sampleUser.email, sampleUser.password_hash],
    function(err) {
      if (err) {
        console.error('Error inserting sample user:', err);
        return;
      }
      
      const userId = this.lastID;
      
      // Insert sample posts
      const samplePosts = [
        {
          title: 'Getting Started with Node.js',
          content: 'Node.js is a powerful JavaScript runtime that allows you to build scalable server-side applications...',
          author_id: userId
        },
        {
          title: 'Understanding REST APIs',
          content: 'REST APIs are a fundamental part of modern web development. They provide a standardized way...',
          author_id: userId
        },
        {
          title: 'Database Design Best Practices',
          content: 'Good database design is crucial for application performance and maintainability...',
          author_id: userId
        },
        {
          title: 'Authentication and Authorization',
          content: 'Security is paramount in web applications. Understanding the difference between authentication...',
          author_id: userId
        },
        {
          title: 'Caching Strategies for Web APIs',
          content: 'Caching can significantly improve API performance and reduce database load...',
          author_id: userId
        },
        {
          title: 'Error Handling in Express.js',
          content: 'Proper error handling is essential for building robust web applications...',
          author_id: userId
        },
        {
          title: 'Testing Node.js Applications',
          content: 'Testing ensures your application works correctly and helps prevent regressions...',
          author_id: userId
        },
        {
          title: 'Deployment Best Practices',
          content: 'Deploying applications to production requires careful planning and consideration...',
          author_id: userId
        },
        {
          title: 'Performance Optimization Techniques',
          content: 'Optimizing performance can greatly improve user experience and reduce costs...',
          author_id: userId
        },
        {
          title: 'Security Best Practices for APIs',
          content: 'APIs are often targets for attacks, so implementing proper security measures...',
          author_id: userId
        },
        {
          title: 'Microservices Architecture',
          content: 'Microservices offer a way to build applications as a collection of loosely coupled services...',
          author_id: userId
        },
        {
          title: 'API Documentation with OpenAPI',
          content: 'Good documentation is essential for API adoption and developer experience...',
          author_id: userId
        }
      ];

      samplePosts.forEach(post => {
        db.run(
          'INSERT INTO posts (title, content, author_id) VALUES (?, ?, ?)',
          [post.title, post.content, post.author_id],
          (err) => {
            if (err) {
              console.error('Error inserting sample post:', err);
            }
          }
        );
      });

      console.log('✅ Sample data inserted successfully');
    }
  );
}

function getDatabase() {
  return db;
}

module.exports = {
  initializeDatabase,
  getDatabase
};
