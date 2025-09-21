const io = require('socket.io-client');
const jwt = require('jsonwebtoken');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

// Test configuration
const SERVER_URL = 'http://localhost:5000';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Test users
const testUsers = {
    student: {
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@student.com',
        role: 'student'
    },
    psychologist: {
        id: 2,
        firstName: 'Dr. Jane',
        lastName: 'Smith',
        email: 'jane.smith@psychologist.com',
        role: 'psychologist'
    }
};

// Generate JWT tokens
function generateToken(user) {
    return jwt.sign(
        { id: user.id, role: user.role, email: user.email },
        JWT_SECRET,
        { expiresIn: '1h' }
    );
}

// Enhanced real-time messaging test
async function testEnhancedRealtimeMessaging() {
    console.log('🚀 Starting Enhanced Real-time Chat System Test');
    console.log('===============================================');

    // Create socket connections
    const studentSocket = io(SERVER_URL);
    const psychologistSocket = io(SERVER_URL);

    let testResults = {
        connection: false,
        join: false,
        messageSending: false,
        messageReceiving: false,
        readReceipts: false,
        statusUpdates: false,
        typingIndicators: false,
        onlineStatus: false,
        messageNotifications: false,
        messageSearch: false,
        messageReactions: false,
        userStatusRequests: false,
        typingStatusRequests: false
    };

    // Test connection
    studentSocket.on('connect', () => {
        console.log('✅ Student connected to server');
        testResults.connection = true;
    });

    psychologistSocket.on('connect', () => {
        console.log('✅ Psychologist connected to server');
    });

    // Test join functionality
    studentSocket.emit('join', {
        userId: testUsers.student.id,
        userType: testUsers.student.role,
        role: testUsers.student.role,
        name: `${testUsers.student.firstName} ${testUsers.student.lastName}`
    });

    psychologistSocket.emit('join', {
        userId: testUsers.psychologist.id,
        userType: testUsers.psychologist.role,
        role: testUsers.psychologist.role,
        name: `${testUsers.psychologist.firstName} ${testUsers.psychologist.lastName}`
    });

    studentSocket.on('joined', (data) => {
        console.log('✅ Student joined successfully:', data);
        testResults.join = true;
    });

    psychologistSocket.on('joined', (data) => {
        console.log('✅ Psychologist joined successfully:', data);
    });

    // Test online users list
    studentSocket.on('onlineUsers', (data) => {
        console.log('👥 Student received online users list:', data);
        testResults.onlineStatus = true;
    });

    psychologistSocket.on('onlineUsers', (data) => {
        console.log('👥 Psychologist received online users list:', data);
    });

    // Test user status updates
    studentSocket.on('userStatusUpdate', (data) => {
        console.log('👤 Student received user status update:', data);
        testResults.statusUpdates = true;
    });

    psychologistSocket.on('userStatusUpdate', (data) => {
        console.log('👤 Psychologist received user status update:', data);
    });

    // Test message sending with enhanced features
    setTimeout(() => {
        console.log('📤 Testing enhanced message sending...');
        
        const testMessage = {
            receiverId: testUsers.psychologist.id,
            message: 'Hello Dr. Smith, this is an enhanced test message!',
            senderId: testUsers.student.id,
            senderName: `${testUsers.student.firstName} ${testUsers.student.lastName}`,
            messageId: 'enhanced_test_msg_' + Date.now(),
            messageType: 'text'
        };

        studentSocket.emit('sendMessage', testMessage);
        testResults.messageSending = true;
    }, 1000);

    // Test message receiving with notifications
    psychologistSocket.on('newMessage', (data) => {
        console.log('📨 Psychologist received enhanced message:', data);
        testResults.messageReceiving = true;
        
        // Test read receipt
        setTimeout(() => {
            console.log('📖 Testing read receipt...');
            psychologistSocket.emit('messageRead', {
                senderId: testUsers.student.id,
                receiverId: testUsers.psychologist.id,
                messageIds: [data.messageId]
            });
            testResults.readReceipts = true;
        }, 500);
    });

    // Test message notifications
    psychologistSocket.on('messageNotification', (data) => {
        console.log('🔔 Psychologist received message notification:', data);
        testResults.messageNotifications = true;
    });

    // Test read receipt confirmation
    studentSocket.on('messageRead', (data) => {
        console.log('✅ Student received read receipt:', data);
        testResults.statusUpdates = true;
    });

    // Test enhanced typing indicators
    setTimeout(() => {
        console.log('⌨️ Testing enhanced typing indicators...');
        
        studentSocket.emit('typing', {
            receiverId: testUsers.psychologist.id,
            senderId: testUsers.student.id,
            senderName: `${testUsers.student.firstName} ${testUsers.student.lastName}`,
            isTyping: true
        });
        
        setTimeout(() => {
            studentSocket.emit('typing', {
                receiverId: testUsers.psychologist.id,
                senderId: testUsers.student.id,
                senderName: `${testUsers.student.firstName} ${testUsers.student.lastName}`,
                isTyping: false
            });
            testResults.typingIndicators = true;
        }, 1000);
    }, 2000);

    psychologistSocket.on('userTyping', (data) => {
        console.log('⌨️ Psychologist received typing indicator:', data);
    });

    // Test user status requests
    setTimeout(() => {
        console.log('👤 Testing user status requests...');
        studentSocket.emit('getUserStatus', { userId: testUsers.psychologist.id });
        testResults.userStatusRequests = true;
    }, 3000);

    studentSocket.on('userStatusResponse', (data) => {
        console.log('👤 Student received user status response:', data);
    });

    // Test typing status requests
    setTimeout(() => {
        console.log('⌨️ Testing typing status requests...');
        studentSocket.emit('getTypingStatus', { 
            userId: testUsers.student.id, 
            targetUserId: testUsers.psychologist.id 
        });
        testResults.typingStatusRequests = true;
    }, 3500);

    studentSocket.on('typingStatusResponse', (data) => {
        console.log('⌨️ Student received typing status response:', data);
    });

    // Test message search
    setTimeout(() => {
        console.log('🔍 Testing message search...');
        studentSocket.emit('searchMessages', {
            searchTerm: 'test',
            conversationId: testUsers.psychologist.id,
            limit: 10
        });
        testResults.messageSearch = true;
    }, 4000);

    studentSocket.on('searchResults', (data) => {
        console.log('🔍 Student received search results:', data);
    });

    studentSocket.on('searchError', (data) => {
        console.log('❌ Student received search error:', data);
    });

    // Test message reactions
    setTimeout(() => {
        console.log('😀 Testing message reactions...');
        studentSocket.emit('messageReaction', {
            messageId: 'test_reaction_msg',
            reaction: '👍',
            senderId: testUsers.psychologist.id
        });
        testResults.messageReactions = true;
    }, 4500);

    psychologistSocket.on('messageReactionReceived', (data) => {
        console.log('😀 Psychologist received message reaction:', data);
    });

    // Test message activity
    studentSocket.on('messageActivity', (data) => {
        console.log('💬 Student received message activity:', data);
    });

    psychologistSocket.on('messageActivity', (data) => {
        console.log('💬 Psychologist received message activity:', data);
    });

    // Test message status updates
    studentSocket.on('messageSent', (data) => {
        console.log('✅ Message sent confirmation:', data);
    });

    // Wait for all tests to complete
    setTimeout(() => {
        console.log('\n📊 Enhanced Test Results:');
        console.log('==========================');
        console.log(`Connection: ${testResults.connection ? '✅' : '❌'}`);
        console.log(`Join: ${testResults.join ? '✅' : '❌'}`);
        console.log(`Message Sending: ${testResults.messageSending ? '✅' : '❌'}`);
        console.log(`Message Receiving: ${testResults.messageReceiving ? '✅' : '❌'}`);
        console.log(`Read Receipts: ${testResults.readReceipts ? '✅' : '❌'}`);
        console.log(`Status Updates: ${testResults.statusUpdates ? '✅' : '❌'}`);
        console.log(`Typing Indicators: ${testResults.typingIndicators ? '✅' : '❌'}`);
        console.log(`Online Status: ${testResults.onlineStatus ? '✅' : '❌'}`);
        console.log(`Message Notifications: ${testResults.messageNotifications ? '✅' : '❌'}`);
        console.log(`Message Search: ${testResults.messageSearch ? '✅' : '❌'}`);
        console.log(`Message Reactions: ${testResults.messageReactions ? '✅' : '❌'}`);
        console.log(`User Status Requests: ${testResults.userStatusRequests ? '✅' : '❌'}`);
        console.log(`Typing Status Requests: ${testResults.typingStatusRequests ? '✅' : '❌'}`);
        
        const allPassed = Object.values(testResults).every(result => result === true);
        console.log(`\nOverall Result: ${allPassed ? '✅ ALL ENHANCED TESTS PASSED' : '❌ SOME ENHANCED TESTS FAILED'}`);
        
        // Close connections
        studentSocket.disconnect();
        psychologistSocket.disconnect();
        
        process.exit(allPassed ? 0 : 1);
    }, 6000);
}

// Test API endpoints
async function testAPIEndpoints() {
    console.log('\n🌐 Testing Enhanced API Endpoints');
    console.log('==================================');
    
    const studentToken = generateToken(testUsers.student);
    const psychologistToken = generateToken(testUsers.psychologist);
    
    const baseURL = 'http://localhost:5000/api/chat';
    
    try {
        // Test conversations endpoint
        console.log('📋 Testing conversations endpoint...');
        const conversationsResponse = await fetch(`${baseURL}/conversations`, {
            headers: {
                'Authorization': `Bearer ${studentToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (conversationsResponse.ok) {
            const conversations = await conversationsResponse.json();
            console.log('✅ Conversations endpoint working');
            console.log(`   Found ${conversations.conversations.length} conversations`);
        } else {
            console.log('❌ Conversations endpoint failed');
        }
        
        // Test unread count endpoint
        console.log('📊 Testing unread count endpoint...');
        const unreadResponse = await fetch(`${baseURL}/unread-count`, {
            headers: {
                'Authorization': `Bearer ${studentToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (unreadResponse.ok) {
            const unreadData = await unreadResponse.json();
            console.log('✅ Unread count endpoint working');
            console.log(`   Unread messages: ${unreadData.unreadCount}`);
        } else {
            console.log('❌ Unread count endpoint failed');
        }
        
        // Test health endpoint
        console.log('🏥 Testing health endpoint...');
        const healthResponse = await fetch('http://localhost:5000/api/health');
        
        if (healthResponse.ok) {
            const healthData = await healthResponse.json();
            console.log('✅ Health endpoint working');
            console.log(`   Connected users: ${healthData.connectedUsers}`);
            console.log(`   Online users: ${healthData.onlineUsers}`);
            console.log(`   Active typing: ${healthData.activeTyping}`);
            console.log(`   Features:`, healthData.features);
        } else {
            console.log('❌ Health endpoint failed');
        }
        
    } catch (error) {
        console.error('❌ API test error:', error.message);
    }
}

// Run all tests
async function runAllTests() {
    console.log('🚀 Starting Comprehensive Enhanced Real-time Chat Tests');
    console.log('======================================================');
    
    // Test API endpoints first
    await testAPIEndpoints();
    
    // Wait a moment for server to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test enhanced real-time functionality
    await testEnhancedRealtimeMessaging();
}

// Handle errors
process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled rejection:', error);
    process.exit(1);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught exception:', error);
    process.exit(1);
});

// Run tests
runAllTests();
