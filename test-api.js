const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
let authToken = '';

async function testAPI() {
  console.log('🧪 Testing Enhanced Blog API...\n');

  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing Health Check...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health Check:', healthResponse.data);
    console.log('');

    // Test 2: Get Posts with Pagination
    console.log('2️⃣ Testing Posts Pagination...');
    const postsResponse = await axios.get(`${BASE_URL}/api/posts?page=1&limit=5`);
    console.log('✅ Posts Retrieved:', postsResponse.data.pagination);
    console.log(`📝 Found ${postsResponse.data.data.length} posts`);
    console.log('');

    // Test 3: Search Posts
    console.log('3️⃣ Testing Post Search...');
    const searchResponse = await axios.get(`${BASE_URL}/api/posts?search=nodejs`);
    console.log('✅ Search Results:', searchResponse.data.pagination);
    console.log(`🔍 Found ${searchResponse.data.data.length} matching posts`);
    console.log('');

    // Test 4: Get Post Statistics
    console.log('4️⃣ Testing Post Statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/api/posts/stats`);
    console.log('✅ Statistics:', statsResponse.data.data);
    console.log('');

    // Test 5: User Registration
    console.log('5️⃣ Testing User Registration...');
    try {
      const registerResponse = await axios.post(`${BASE_URL}/api/users/register`, {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      });
      console.log('✅ User Registered:', registerResponse.data.message);
      authToken = registerResponse.data.data.token;
      console.log('🔑 Auth Token:', authToken.substring(0, 20) + '...');
    } catch (error) {
      if (error.response?.status === 409) {
        console.log('⚠️ User already exists, trying login...');
        const loginResponse = await axios.post(`${BASE_URL}/api/users/login`, {
          username: 'testuser',
          password: 'password123'
        });
        authToken = loginResponse.data.data.token;
        console.log('✅ User Logged In');
        console.log('🔑 Auth Token:', authToken.substring(0, 20) + '...');
      } else {
        throw error;
      }
    }
    console.log('');

    // Test 6: Create Post (with authentication)
    if (authToken) {
      console.log('6️⃣ Testing Post Creation...');
      const createResponse = await axios.post(`${BASE_URL}/api/posts`, {
        title: 'Test Post from API Test',
        content: 'This is a test post created during API testing.',
        status: 'published'
      }, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      console.log('✅ Post Created:', createResponse.data.message);
      console.log('📝 Post ID:', createResponse.data.data.id);
      console.log('');
    }

    // Test 7: Advanced Search
    console.log('7️⃣ Testing Advanced Search...');
    const advancedSearchResponse = await axios.get(`${BASE_URL}/api/posts/search?q=javascript&page=1&limit=3`);
    console.log('✅ Advanced Search Results:', advancedSearchResponse.data.pagination);
    console.log(`🔍 Found ${advancedSearchResponse.data.data.length} matching posts`);
    console.log('');

    // Test 8: Filter by Author
    console.log('8️⃣ Testing Author Filter...');
    const authorFilterResponse = await axios.get(`${BASE_URL}/api/posts?author=admin&status=published`);
    console.log('✅ Author Filter Results:', authorFilterResponse.data.pagination);
    console.log(`👤 Found ${authorFilterResponse.data.data.length} posts by admin`);
    console.log('');

    console.log('🎉 All tests completed successfully!');
    console.log('\n📊 API Summary:');
    console.log(`   • Health Check: ✅`);
    console.log(`   • Posts Pagination: ✅`);
    console.log(`   • Post Search: ✅`);
    console.log(`   • Post Statistics: ✅`);
    console.log(`   • User Authentication: ✅`);
    console.log(`   • Post Creation: ✅`);
    console.log(`   • Advanced Search: ✅`);
    console.log(`   • Author Filtering: ✅`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testAPI();
}

module.exports = { testAPI };
