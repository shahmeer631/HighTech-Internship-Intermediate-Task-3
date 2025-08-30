const redis = require('redis');

let redisClient = null;
let memoryCache = new Map();
const CACHE_TTL = 300; // 5 minutes in seconds

async function initializeCache() {
  try {
    // Try to connect to Redis
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });

    redisClient.on('error', (err) => {
      console.log('⚠️ Redis connection failed, falling back to in-memory cache');
      redisClient = null;
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected successfully');
    });

    await redisClient.connect();
  } catch (error) {
    console.log('⚠️ Redis connection failed, using in-memory cache');
    redisClient = null;
  }
}

async function getCache(key) {
  try {
    if (redisClient && redisClient.isReady) {
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } else {
      const item = memoryCache.get(key);
      if (item && Date.now() < item.expiry) {
        return item.value;
      }
      memoryCache.delete(key);
      return null;
    }
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
}

async function setCache(key, value, ttl = CACHE_TTL) {
  try {
    if (redisClient && redisClient.isReady) {
      await redisClient.setEx(key, ttl, JSON.stringify(value));
    } else {
      memoryCache.set(key, {
        value,
        expiry: Date.now() + (ttl * 1000)
      });
    }
  } catch (error) {
    console.error('Cache set error:', error);
  }
}

async function deleteCache(key) {
  try {
    if (redisClient && redisClient.isReady) {
      await redisClient.del(key);
    } else {
      memoryCache.delete(key);
    }
  } catch (error) {
    console.error('Cache delete error:', error);
  }
}

async function clearCache(pattern = '*') {
  try {
    if (redisClient && redisClient.isReady) {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    } else {
      memoryCache.clear();
    }
  } catch (error) {
    console.error('Cache clear error:', error);
  }
}

function generateCacheKey(prefix, params) {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}:${params[key]}`)
    .join('|');
  return `${prefix}:${sortedParams}`;
}

module.exports = {
  initializeCache,
  getCache,
  setCache,
  deleteCache,
  clearCache,
  generateCacheKey
};
