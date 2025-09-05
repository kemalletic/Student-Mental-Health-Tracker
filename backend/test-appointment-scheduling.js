const fetch = require('node-fetch');

async function testAppointmentScheduling() {
    try {
        console.log('Testing appointment scheduling...');
        
        // Test data
        const testData = {
            patientId: 2, // Tarik Coralic
            date: '2024-01-15',
            time: '14:00',
            duration: 60,
            type: 'initial',
            notes: 'Test appointment',
            location: 'video_call'
        };
        
        console.log('Test data:', testData);
        
        // You'll need to get a valid token first
        // For now, let's just test the endpoint structure
        const response = await fetch('http://localhost:5000/api/appointments/schedule', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer test-token' // This will fail auth, but we can see the structure
            },
            body: JSON.stringify(testData)
        });
        
        console.log('Response status:', response.status);
        const responseText = await response.text();
        console.log('Response body:', responseText);
        
    } catch (error) {
        console.error('Error testing appointment scheduling:', error);
    }
}

// Run the test
testAppointmentScheduling();



