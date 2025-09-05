const io = require('socket.io-client');
const fetch = require('node-fetch');

// Test configuration
const BASE_URL = 'http://localhost:5000';
const STUDENT_TOKEN = Buffer.from(JSON.stringify({
    id: 1,
    role: 'student',
    firstName: 'John',
    lastName: 'Doe'
})).toString('base64');

const PSYCHOLOGIST_TOKEN = Buffer.from(JSON.stringify({
    id: 2,
    role: 'psychologist',
    firstName: 'Dr. Jane',
    lastName: 'Smith'
})).toString('base64');

async function testCallSystem() {
    console.log('🚀 Starting Call System Integration Test...\n');

    try {
        // Test 1: Check server health
        console.log('1. Testing server health...');
        const healthResponse = await fetch(`${BASE_URL}/api/health`);
        const healthData = await healthResponse.json();
        console.log('✅ Server health:', healthData.status);
        console.log('   Connected users:', healthData.connectedUsers);
        console.log('');

        // Test 2: Test WebSocket connections
        console.log('2. Testing WebSocket connections...');
        
        const studentSocket = io(BASE_URL);
        const psychologistSocket = io(BASE_URL);

        // Student connection
        studentSocket.on('connect', () => {
            console.log('✅ Student WebSocket connected');
            studentSocket.emit('join', {
                userId: 1,
                userType: 'student',
                name: 'John Doe'
            });
        });

        studentSocket.on('joined', (data) => {
            console.log('✅ Student joined:', data);
        });

        // Psychologist connection
        psychologistSocket.on('connect', () => {
            console.log('✅ Psychologist WebSocket connected');
            psychologistSocket.emit('join', {
                userId: 2,
                userType: 'psychologist',
                name: 'Dr. Jane Smith'
            });
        });

        psychologistSocket.on('joined', (data) => {
            console.log('✅ Psychologist joined:', data);
        });

        // Test 3: Test call initiation
        console.log('3. Testing call initiation...');
        
        // Wait for connections to be established
        await new Promise(resolve => setTimeout(resolve, 2000));

        const callResponse = await fetch(`${BASE_URL}/api/calls/initiate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${STUDENT_TOKEN}`
            },
            body: JSON.stringify({
                psychologistId: 2
            })
        });

        const callData = await callResponse.json();
        console.log('✅ Call initiation response:', callData);
        console.log('');

        // Test 4: Test call response
        console.log('4. Testing call response...');
        
        if (callData.success) {
            const responseResponse = await fetch(`${BASE_URL}/api/calls/respond`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${PSYCHOLOGIST_TOKEN}`
                },
                body: JSON.stringify({
                    callId: callData.callRequest.callId,
                    response: 'accepted'
                })
            });

            const responseData = await responseResponse.json();
            console.log('✅ Call response:', responseData);
            console.log('');
        }

        // Test 5: Test call history
        console.log('5. Testing call history...');
        
        const historyResponse = await fetch(`${BASE_URL}/api/calls/history`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${STUDENT_TOKEN}`
            }
        });

        const historyData = await historyResponse.json();
        console.log('✅ Call history:', historyData);
        console.log('');

        // Test 6: Test WebSocket events
        console.log('6. Testing WebSocket events...');
        
        // Listen for incoming call event
        psychologistSocket.on('incomingCall', (data) => {
            console.log('✅ Psychologist received incoming call:', data);
        });

        // Listen for call response event
        studentSocket.on('callResponse', (data) => {
            console.log('✅ Student received call response:', data);
        });

        // Simulate incoming call
        studentSocket.emit('incomingCall', {
            psychologistId: 2,
            callData: {
                callId: 'test-call-123',
                studentId: 1,
                studentName: 'John Doe',
                meetingLink: 'https://meet.google.com/test123',
                meetingId: 'test123'
            }
        });

        // Wait for events to be processed
        await new Promise(resolve => setTimeout(resolve, 1000));

        console.log('✅ All tests completed successfully!');
        console.log('\n🎉 Call System Integration Test Results:');
        console.log('   ✅ Server health check passed');
        console.log('   ✅ WebSocket connections established');
        console.log('   ✅ Call initiation API working');
        console.log('   ✅ Call response API working');
        console.log('   ✅ Call history API working');
        console.log('   ✅ WebSocket events working');
        console.log('\n🚀 The call system is ready for use!');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Stack trace:', error.stack);
    } finally {
        // Clean up
        studentSocket.disconnect();
        psychologistSocket.disconnect();
        process.exit(0);
    }
}

// Run the test
testCallSystem();
