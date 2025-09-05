// Using built-in http module
const http = require('http');

async function testProgressEndpoint() {
    try {
        console.log('Testing progress endpoint...');
        
        // Test with a sample student user (Student ID 2 has assessments with answers)
        const testUser = {
            id: 2, // Student ID 2 has assessments with answers
            role: 'student',
            firstName: 'Tarik',
            lastName: 'Coralic'
        };
        
        const token = Buffer.from(JSON.stringify(testUser)).toString('base64');
        
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: '/api/assessments/student/progress',
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        };
        
        const response = await new Promise((resolve, reject) => {
            const req = http.request(options, (res) => {
                let data = '';
                res.on('data', (chunk) => data += chunk);
                res.on('end', () => {
                    resolve({
                        status: res.statusCode,
                        data: data
                    });
                });
            });
            
            req.on('error', reject);
            req.end();
        });
        
        console.log('Response status:', response.status);
        console.log('Response data:', response.data);
        
    } catch (error) {
        console.error('Test failed:', error.message);
    }
}

testProgressEndpoint();
