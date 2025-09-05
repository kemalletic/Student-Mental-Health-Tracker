const http = require('http');

async function testBackendConnection() {
    console.log('Testing backend connection...');
    
    const options = {
        hostname: '127.0.0.1',
        port: 5000,
        path: '/api/health',
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    const req = http.request(options, (res) => {
        console.log(`✅ Backend responded with status: ${res.statusCode}`);
        console.log(`Headers:`, res.headers);
        
        let data = '';
        res.on('data', (chunk) => {
            data += chunk;
        });
        
        res.on('end', () => {
            try {
                const response = JSON.parse(data);
                console.log('Response body:', response);
            } catch (e) {
                console.log('Raw response:', data);
            }
        });
    });
    
    req.on('error', (error) => {
        console.error('❌ Connection error:', error.message);
        console.log('\nPossible issues:');
        console.log('1. Backend server is not running');
        console.log('2. Backend is running on a different port');
        console.log('3. Firewall blocking the connection');
    });
    
    req.setTimeout(5000, () => {
        console.error('❌ Request timeout - backend not responding');
        req.destroy();
    });
    
    req.end();
}

testBackendConnection();




