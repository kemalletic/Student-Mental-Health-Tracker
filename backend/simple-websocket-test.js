const io = require('socket.io-client');

console.log('🧪 Starting Simple WebSocket Connection Test');
console.log('===========================================');

// Test basic connection
const socket = io('http://localhost:5000');

socket.on('connect', () => {
    console.log('✅ Connected to server successfully');
    console.log('Socket ID:', socket.id);
    
    // Test join event
    socket.emit('join', {
        userId: 1,
        userType: 'student',
        role: 'student',
        name: 'Test Student'
    });
});

socket.on('joined', (data) => {
    console.log('✅ Join successful:', data);
    
    // Test basic message
    socket.emit('sendMessage', {
        receiverId: 2,
        message: 'Hello from test!',
        senderId: 1,
        senderName: 'Test Student',
        messageId: 'test_' + Date.now()
    });
});

socket.on('newMessage', (data) => {
    console.log('✅ Message received:', data);
});

socket.on('messageSent', (data) => {
    console.log('✅ Message sent confirmation:', data);
});

socket.on('connect_error', (error) => {
    console.error('❌ Connection error:', error.message);
    console.log('Make sure the server is running on http://localhost:5000');
});

socket.on('disconnect', (reason) => {
    console.log('❌ Disconnected:', reason);
});

// Test after 2 seconds
setTimeout(() => {
    console.log('\n📊 Test Results:');
    console.log('Connected:', socket.connected);
    console.log('Socket ID:', socket.id);
    
    if (socket.connected) {
        console.log('✅ Basic WebSocket connection working');
    } else {
        console.log('❌ WebSocket connection failed');
        console.log('Please check:');
        console.log('1. Is the server running? (node server.js)');
        console.log('2. Is the server listening on port 5000?');
        console.log('3. Are there any firewall issues?');
    }
    
    socket.disconnect();
    process.exit(socket.connected ? 0 : 1);
}, 3000);
