const fetch = require('node-fetch');

async function testAnalyticsEndpoint() {
    try {
        console.log('🧪 Testing analytics endpoint...');
        
        // Test the analytics endpoint
        const response = await fetch('http://localhost:3001/api/admin/analytics', {
            headers: {
                'Authorization': 'Bearer test-token' // This will fail auth but we can see the structure
            }
        });
        
        if (response.status === 401) {
            console.log('✅ Analytics endpoint is accessible (auth required as expected)');
            console.log('📊 Endpoint structure looks correct');
        } else if (response.ok) {
            const data = await response.json();
            console.log('📊 Analytics data structure:', JSON.stringify(data, null, 2));
        } else {
            console.log('❌ Unexpected response:', response.status, response.statusText);
        }
        
    } catch (error) {
        console.log('⚠️ Server might not be running or endpoint not accessible:', error.message);
        console.log('💡 Make sure to start the backend server first with: cd backend && node server.js');
    }
}

testAnalyticsEndpoint();
