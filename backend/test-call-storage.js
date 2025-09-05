const sequelize = require('./config/database');
const CallRequest = require('./models/CallRequest');

async function testCallStorage() {
    try {
        console.log('🧪 Testing Call Storage...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Test creating a call request directly
        console.log('📝 Testing direct call creation...');
        
        const testCall = await CallRequest.create({
            callId: 'test-call-' + Date.now(),
            studentId: 2,
            psychologistId: 3,
            status: 'pending',
            meetingLink: 'https://meet.google.com/test123',
            meetingId: 'test123'
        });

        console.log('✅ Call created successfully:', testCall.toJSON());

        // Check if it's in the database
        const [calls] = await sequelize.query("SELECT * FROM call_requests WHERE callId = ?", {
            replacements: [testCall.callId]
        });

        console.log('📊 Calls found in database:', calls.length);
        if (calls.length > 0) {
            console.log('✅ Call found in database:', calls[0]);
        } else {
            console.log('❌ Call not found in database!');
        }

        // Test the API endpoint
        console.log('\n🌐 Testing API endpoint...');
        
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

        const studentToken = Buffer.from(JSON.stringify({
            id: 2,
            role: 'student',
            firstName: 'Tarik',
            lastName: 'Coralic'
        })).toString('base64');

        const response = await makeRequest('http://localhost:5000/api/calls/initiate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${studentToken}`
            },
            body: JSON.stringify({
                psychologistId: 3
            })
        });

        console.log('📊 API Response Status:', response.status);
        const data = await response.json();
        console.log('📄 API Response:', JSON.stringify(data, null, 2));

        if (data.success) {
            // Check if the call was stored
            const [apiCalls] = await sequelize.query("SELECT * FROM call_requests WHERE callId = ?", {
                replacements: [data.callRequest.callId]
            });

            console.log('📊 API call found in database:', apiCalls.length);
            if (apiCalls.length > 0) {
                console.log('✅ API call stored successfully:', apiCalls[0]);
            } else {
                console.log('❌ API call NOT stored in database!');
            }
        }

        // Clean up test data
        await testCall.destroy();
        console.log('🧹 Test call cleaned up');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Stack trace:', error.stack);
    } finally {
        await sequelize.close();
    }
}

testCallStorage();
