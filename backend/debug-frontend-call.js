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
                    resolve({ json: () => jsonData, status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300 });
                } catch (e) {
                    resolve({ json: () => data, status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300 });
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

async function debugFrontendCall() {
    console.log('🔍 Debugging Frontend Call Issue...\n');

    const BASE_URL = 'http://localhost:5000';
    
    // Test different user scenarios
    const testUsers = [
        {
            id: 2,
            role: 'student',
            firstName: 'Tarik',
            lastName: 'Coralic',
            name: 'Tarik Coralic'
        },
        {
            id: 57,
            role: 'student', 
            firstName: 'Alex',
            lastName: 'Smith',
            name: 'Alex Smith'
        }
    ];

    for (const user of testUsers) {
        console.log(`\n🧪 Testing with ${user.name} (ID: ${user.id}):`);
        
        const token = Buffer.from(JSON.stringify(user)).toString('base64');
        console.log(`   Token: ${token}`);

        try {
            // Test 1: Check if user has psychologist assigned
            console.log('   1. Checking psychologist assignment...');
            const relationshipResponse = await makeRequest(`${BASE_URL}/api/auth/student/psychologist/${user.id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (relationshipResponse.ok) {
                const relationshipData = await relationshipResponse.json();
                console.log(`   ✅ Psychologist assignment check: ${relationshipData.success ? 'Success' : 'Failed'}`);
                if (relationshipData.psychologist) {
                    console.log(`   👨‍⚕️ Assigned to: ${relationshipData.psychologist.firstName} ${relationshipData.psychologist.lastName} (ID: ${relationshipData.psychologist.id})`);
                    
                    // Test 2: Try to initiate call
                    console.log('   2. Testing call initiation...');
                    const callResponse = await makeRequest(`${BASE_URL}/api/calls/initiate`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            psychologistId: relationshipData.psychologist.id
                        })
                    });

                    console.log(`   📊 Call response status: ${callResponse.status}`);
                    const callData = await callResponse.json();
                    console.log(`   📄 Call response:`, JSON.stringify(callData, null, 2));

                    if (callData.success) {
                        console.log(`   ✅ Call initiation successful!`);
                        console.log(`   📞 Call ID: ${callData.callRequest.callId}`);
                        console.log(`   🔗 Meeting Link: ${callData.callRequest.meetingLink}`);
                    } else {
                        console.log(`   ❌ Call initiation failed: ${callData.message}`);
                    }
                } else {
                    console.log(`   ❌ No psychologist assigned to ${user.name}`);
                }
            } else {
                console.log(`   ❌ Failed to check psychologist assignment: ${relationshipResponse.status}`);
            }

        } catch (error) {
            console.log(`   ❌ Error testing ${user.name}: ${error.message}`);
        }
    }

    console.log('\n💡 Frontend Debugging Tips:');
    console.log('1. Open browser Developer Tools (F12)');
    console.log('2. Go to Console tab and look for JavaScript errors');
    console.log('3. Go to Network tab and check the initiate request');
    console.log('4. Make sure you are logged in as a student with an assigned psychologist');
    console.log('5. Check if the server is running on http://localhost:5000');
}

debugFrontendCall();
