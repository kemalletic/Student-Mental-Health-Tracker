const http = require('http');
const io = require('socket.io-client');

console.log('🔍 Chat System Diagnostic Tool');
console.log('==============================');

// Test 1: Check if server is running
console.log('\n1. Testing server availability...');
const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/health',
    method: 'GET'
};

const req = http.request(options, (res) => {
    console.log('✅ Server is running on port 5000');
    console.log('Status:', res.statusCode);
    
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    
    res.on('end', () => {
        try {
            const healthData = JSON.parse(data);
            console.log('Health check response:', healthData);
            
            if (healthData.features) {
                console.log('✅ Enhanced features detected');
            } else {
                console.log('⚠️  Basic server (enhanced features may not be loaded)');
            }
        } catch (e) {
            console.log('⚠️  Could not parse health response');
        }
        
        // Test 2: WebSocket connection
        testWebSocketConnection();
    });
});

req.on('error', (error) => {
    console.log('❌ Server is not running or not accessible');
    console.log('Error:', error.message);
    console.log('\nTo fix this:');
    console.log('1. Make sure you are in the backend directory');
    console.log('2. Run: node server.js');
    console.log('3. Check if port 5000 is available');
    process.exit(1);
});

req.end();

// Test 2: WebSocket connection
function testWebSocketConnection() {
    console.log('\n2. Testing WebSocket connection...');
    
    const socket = io('http://localhost:5000', {
        timeout: 5000,
        forceNew: true
    });
    
    let connected = false;
    let joined = false;
    
    socket.on('connect', () => {
        console.log('✅ WebSocket connected successfully');
        connected = true;
        
        // Test join
        socket.emit('join', {
            userId: 999,
            userType: 'student',
            role: 'student',
            name: 'Diagnostic Test User'
        });
    });
    
    socket.on('joined', (data) => {
        console.log('✅ Join event successful:', data);
        joined = true;
    });
    
    socket.on('connect_error', (error) => {
        console.log('❌ WebSocket connection failed');
        console.log('Error:', error.message);
        console.log('\nPossible causes:');
        console.log('1. CORS issues');
        console.log('2. Firewall blocking WebSocket connections');
        console.log('3. Server not properly configured for WebSocket');
    });
    
    socket.on('disconnect', (reason) => {
        console.log('WebSocket disconnected:', reason);
    });
    
    // Test after 3 seconds
    setTimeout(() => {
        console.log('\n📊 WebSocket Test Results:');
        console.log('Connected:', connected);
        console.log('Joined:', joined);
        
        if (connected && joined) {
            console.log('✅ WebSocket system working correctly');
        } else if (connected) {
            console.log('⚠️  WebSocket connected but join failed');
            console.log('Check server-side join handler');
        } else {
            console.log('❌ WebSocket connection failed');
        }
        
        socket.disconnect();
        
        // Test 3: Database connection
        testDatabaseConnection();
    }, 3000);
}

// Test 3: Database connection
function testDatabaseConnection() {
    console.log('\n3. Testing database connection...');
    
    try {
        const sequelize = require('./config/database');
        const Chat = require('./models/Chat');
        
        Chat.count()
            .then(count => {
                console.log('✅ Database connected successfully');
                console.log('Chat messages in database:', count);
                
                console.log('\n🎉 All systems operational!');
                console.log('Your enhanced real-time messaging system is ready to use.');
            })
            .catch(error => {
                console.log('❌ Database connection failed');
                console.log('Error:', error.message);
                console.log('\nTo fix this:');
                console.log('1. Check database configuration in config/database.js');
                console.log('2. Make sure MySQL is running');
                console.log('3. Verify database credentials');
            });
    } catch (error) {
        console.log('❌ Could not load database modules');
        console.log('Error:', error.message);
    }
}
