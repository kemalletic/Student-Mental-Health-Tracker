// Simple call system test without WebSocket dependencies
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

async function testCallSystem() {
    console.log('🧪 Simple Call System Test...\n');

    const BASE_URL = 'http://localhost:5000';
    
    // Create test tokens
    const studentToken = Buffer.from(JSON.stringify({
        id: 2, // Tarik Coralic
        role: 'student',
        firstName: 'Tarik',
        lastName: 'Coralic'
    })).toString('base64');

    const psychologistToken = Buffer.from(JSON.stringify({
        id: 3, // Cokk Cok
        role: 'psychologist',
        firstName: 'Cokk',
        lastName: 'Cok'
    })).toString('base64');

    try {
        // Test 1: Server health check
        console.log('1. Testing server health...');
        const healthResponse = await makeRequest(`${BASE_URL}/api/health`);
        const healthData = await healthResponse.json();
        console.log('Health check:', healthData);

        if (healthData.status !== 'OK') {
            console.log('❌ Server health check failed');
            return;
        }
        console.log('✅ Server is running');

        // Test 2: Call initiation
        console.log('\n2. Testing call initiation...');
        
        const callResponse = await makeRequest(`${BASE_URL}/api/calls/initiate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${studentToken}`
            },
            body: JSON.stringify({
                psychologistId: 3
            })
        });

        const callData = await callResponse.json();
        console.log('Call initiation response:', callData);

        if (!callData.success) {
            console.log('❌ Call initiation failed:', callData.message);
            return;
        }
        console.log('✅ Call initiated successfully');

        // Test 3: Call response
        console.log('\n3. Testing call response...');
        
        const responseResponse = await makeRequest(`${BASE_URL}/api/calls/respond`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${psychologistToken}`
            },
            body: JSON.stringify({
                callId: callData.callRequest.callId,
                response: 'accepted'
            })
        });

        const responseData = await responseResponse.json();
        console.log('Call response:', responseData);

        if (!responseData.success) {
            console.log('❌ Call response failed:', responseData.message);
            return;
        }
        console.log('✅ Call response successful');

        // Results
        console.log('\n🎯 Test Results:');
        console.log(`   - Server Health: ✅`);
        console.log(`   - Call Initiation: ✅`);
        console.log(`   - Call Response: ✅`);

        console.log('\n🎉 Basic call system is working!');
        console.log('💡 Note: WebSocket notifications require both users to be connected to test properly.');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        if (error.code === 'ECONNREFUSED') {
            console.log('💡 Make sure the server is running: npm start');
        }
    }
}

testCallSystem();
