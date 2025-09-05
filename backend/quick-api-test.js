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

async function quickTest() {
    console.log('🧪 Quick API Test...\n');

    const studentToken = Buffer.from(JSON.stringify({
        id: 2,
        role: 'student',
        firstName: 'Tarik',
        lastName: 'Coralic'
    })).toString('base64');

    try {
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

        console.log(`📊 Status: ${response.status}`);
        const data = await response.json();
        console.log('📄 Response:', JSON.stringify(data, null, 2));

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

quickTest();
