const https = require('https');
const http = require('http');

async function makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const client = isHttps ? https : http;
        
        const req = client.request(urlObj, {
            method: options.method || 'GET',
            headers: options.headers || {}
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(data);
                    resolve({ json: () => jsonData, status: res.statusCode });
                } catch (e) {
                    resolve({ json: () => data, status: res.statusCode });
                }
            });
        });
        
        req.on('error', reject);
        
        if (options.body) {
            req.write(options.body);
        }
        
        req.end();
    });
}

async function testStudentCall() {
    console.log('🧪 Testing Student Call with Exact Frontend Parameters...\n');

    const BASE_URL = 'http://localhost:5000';
    
    // Create the exact same token that the frontend would create
    const studentToken = Buffer.from(JSON.stringify({
        id: 2, // Tarik Coralic
        role: 'student',
        firstName: 'Tarik',
        lastName: 'Coralic'
    })).toString('base64');

    console.log('📋 Test Parameters:');
    console.log(`   Student ID: 2 (Tarik Coralic)`);
    console.log(`   Psychologist ID: 3 (Cokk Cok)`);
    console.log(`   Token: ${studentToken}`);

    try {
        // Test the exact API call the frontend makes
        console.log('\n📞 Making API call...');
        
        const response = await makeRequest(`${BASE_URL}/api/calls/initiate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${studentToken}`
            },
            body: JSON.stringify({
                psychologistId: 3
            })
        });

        console.log(`\n📊 Response Status: ${response.status}`);
        const data = await response.json();
        console.log('📄 Response Body:', JSON.stringify(data, null, 2));

        if (data.success) {
            console.log('\n✅ API call successful!');
            console.log(`   Call ID: ${data.callRequest.callId}`);
            console.log(`   Meeting Link: ${data.callRequest.meetingLink}`);
        } else {
            console.log('\n❌ API call failed!');
            console.log(`   Error: ${data.message}`);
        }

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Make sure the server is running: npm start');
        }
    }
}

testStudentCall();
