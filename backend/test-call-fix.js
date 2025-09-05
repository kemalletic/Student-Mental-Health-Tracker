const io = require('socket.io-client');

// Test the call system with proper WebSocket targeting
async function testCallFix() {
    console.log('🧪 Testing Call System Fix...\n');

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
        // Test 1: WebSocket connections
        console.log('1. Testing WebSocket connections...');
        
        const studentSocket = io(BASE_URL);
        const psychologistSocket = io(BASE_URL);

        let studentConnected = false;
        let psychologistConnected = false;

        // Student connection
        studentSocket.on('connect', () => {
            console.log('✅ Student WebSocket connected');
            studentSocket.emit('join', {
                userId: 2,
                userType: 'student',
                name: 'Tarik Coralic'
            });
        });

        studentSocket.on('joined', (data) => {
            console.log('✅ Student joined:', data);
            studentConnected = true;
        });

        // Psychologist connection
        psychologistSocket.on('connect', () => {
            console.log('✅ Psychologist WebSocket connected');
            psychologistSocket.emit('join', {
                userId: 3,
                userType: 'psychologist',
                name: 'Cokk Cok'
            });
        });

        psychologistSocket.on('joined', (data) => {
            console.log('✅ Psychologist joined:', data);
            psychologistConnected = true;
        });

        // Wait for connections
        await new Promise(resolve => setTimeout(resolve, 3000));

        if (!studentConnected || !psychologistConnected) {
            console.log('❌ WebSocket connections failed');
            console.log(`   Student connected: ${studentConnected}`);
            console.log(`   Psychologist connected: ${psychologistConnected}`);
            // Clean up and exit
            if (studentSocket) studentSocket.disconnect();
            if (psychologistSocket) psychologistSocket.disconnect();
            return;
        }

        // Test 2: Call initiation
        console.log('\n2. Testing call initiation...');
        
        const callResponse = await fetch(`${BASE_URL}/api/calls/initiate`, {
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

        // Test 3: WebSocket event handling
        console.log('\n3. Testing WebSocket events...');
        
        let incomingCallReceived = false;
        let callResponseReceived = false;

        // Listen for incoming call
        psychologistSocket.on('incomingCall', (data) => {
            console.log('✅ Psychologist received incoming call:', data);
            incomingCallReceived = true;
        });

        // Listen for call response
        studentSocket.on('callResponse', (data) => {
            console.log('✅ Student received call response:', data);
            callResponseReceived = true;
        });

        // Wait for incoming call event
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (!incomingCallReceived) {
            console.log('❌ Incoming call event not received by psychologist');
        }

        // Test 4: Call response
        console.log('\n4. Testing call response...');
        
        const responseResponse = await fetch(`${BASE_URL}/api/calls/respond`, {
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

        // Wait for call response event
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (!callResponseReceived) {
            console.log('❌ Call response event not received by student');
        }

        // Results
        console.log('\n🎯 Test Results:');
        console.log(`   - WebSocket Connections: ${studentConnected && psychologistConnected ? '✅' : '❌'}`);
        console.log(`   - Call Initiation: ${callData.success ? '✅' : '❌'}`);
        console.log(`   - Incoming Call Event: ${incomingCallReceived ? '✅' : '❌'}`);
        console.log(`   - Call Response: ${responseData.success ? '✅' : '❌'}`);
        console.log(`   - Call Response Event: ${callResponseReceived ? '✅' : '❌'}`);

        if (studentConnected && psychologistConnected && callData.success && incomingCallReceived && responseData.success && callResponseReceived) {
            console.log('\n🎉 All tests passed! Call system is working correctly.');
        } else {
            console.log('\n⚠️  Some tests failed. Check the issues above.');
        }

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    } finally {
        // Clean up
        if (studentSocket) studentSocket.disconnect();
        if (psychologistSocket) psychologistSocket.disconnect();
        process.exit(0);
    }
}

testCallFix();
