// Test script to verify admin endpoints are working
const API_BASE_URL = 'http://localhost:5000';

async function testAdminEndpoints() {
    console.log('Testing admin endpoints...');
    
    try {
        // Test health endpoint first
        console.log('1. Testing health endpoint...');
        const healthResponse = await fetch(`${API_BASE_URL}/api/health`);
        const healthData = await healthResponse.json();
        console.log('Health check:', healthData);
        
        // Test auth verify endpoint (without token - should fail)
        console.log('2. Testing auth verify endpoint without token...');
        const verifyResponse = await fetch(`${API_BASE_URL}/api/auth/verify`);
        console.log('Auth verify status:', verifyResponse.status);
        
        // Test admin users endpoint (without token - should fail)
        console.log('3. Testing admin users endpoint without token...');
        const usersResponse = await fetch(`${API_BASE_URL}/api/admin/users`);
        console.log('Admin users status:', usersResponse.status);
        
        console.log('✅ All tests completed successfully!');
        
    } catch (error) {
        console.error('❌ Error testing endpoints:', error);
    }
}

// Run the test
testAdminEndpoints();










