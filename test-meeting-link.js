// Test script to debug meeting link flow
const fetch = require('node-fetch');

async function testMeetingLinkFlow() {
    console.log('🧪 Testing meeting link flow...');
    
    try {
        // Test sending meeting link
        const response = await fetch('http://localhost:5000/api/calls/send-meeting-link', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + Buffer.from(JSON.stringify({
                    id: 2, 
                    role: 'student', 
                    firstName: 'Test', 
                    lastName: 'Student'
                })).toString('base64')
            },
            body: JSON.stringify({
                meetingLink: 'https://meet.google.com/test-meeting-123',
                meetingId: 'test-meeting-123'
            })
        });
        
        const data = await response.json();
        console.log('📤 Send meeting link response:', data);
        
        if (data.success) {
            console.log('✅ Meeting link sent successfully');
        } else {
            console.log('❌ Failed to send meeting link:', data.message);
        }
        
    } catch (error) {
        console.error('❌ Error testing meeting link flow:', error);
    }
}

// Run the test
testMeetingLinkFlow();
