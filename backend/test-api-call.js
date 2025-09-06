const fetch = require('node-fetch');

async function testDashboardAPI() {
    try {
        console.log('🧪 Testing dashboard API endpoint...');
        
        // Create a mock JWT token for testing
        const mockUser = {
            id: 3,
            role: 'psychologist',
            firstName: 'Cokk',
            lastName: 'Cok',
            email: 'cokcok@example.com'
        };
        
        const token = Buffer.from(JSON.stringify(mockUser)).toString('base64');
        
        const response = await fetch('http://localhost:5000/api/assessments/psychologist/dashboard-stats', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers.raw());
        
        const responseText = await response.text();
        console.log('Response body:', responseText);
        
        if (response.ok) {
            const data = JSON.parse(responseText);
            console.log('✅ API call successful:', data);
        } else {
            console.log('❌ API call failed with status:', response.status);
        }
        
    } catch (error) {
        console.error('❌ Error testing API:', error);
    }
}

testDashboardAPI();
