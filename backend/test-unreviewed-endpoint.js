const fetch = require('node-fetch');

async function testUnreviewedEndpoint() {
    try {
        // Create a test psychologist user token (base64 encoded)
        const testUser = {
            id: 3,
            email: 'cokcok@example.com',
            firstName: 'Cokk',
            lastName: 'Cok',
            role: 'psychologist'
        };
        
        const token = Buffer.from(JSON.stringify(testUser)).toString('base64');
        
        console.log('Testing unreviewed assessments endpoint...');
        console.log('Token:', token);
        
        const response = await fetch('http://localhost:5000/api/assessments/unreviewed', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));
        
        if (response.ok) {
            const data = await response.json();
            console.log('Response data:', JSON.stringify(data, null, 2));
        } else {
            const errorText = await response.text();
            console.log('Error response:', errorText);
        }
        
    } catch (error) {
        console.error('Test error:', error);
    }
}

testUnreviewedEndpoint();










