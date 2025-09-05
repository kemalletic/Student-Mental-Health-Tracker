const fetch = require('node-fetch');

async function testApiRequest() {
    try {
        console.log('Testing API request...');
        
        // Simulate the request that the frontend is making
        const requestData = {
            studentId: 2,
            title: 'Test Assessment',
            description: 'Test description',
            dueDate: null,
            isUrgent: false,
            questions: [
                {
                    type: 'scale',
                    questionText: 'How are you feeling today?',
                    isRequired: true,
                    order: 1,
                    scaleMin: 1,
                    scaleMax: 5,
                    scaleLabels: {
                        '1': 'Not at all',
                        '2': 'Rarely',
                        '3': 'Sometimes',
                        '4': 'Nearly every day',
                        '5': 'Every day'
                    },
                    riskWeight: 1,
                    criticalThreshold: 5
                }
            ]
        };
        
        console.log('Request data:', JSON.stringify(requestData, null, 2));
        
        const response = await fetch('http://localhost:5000/api/assessments/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer test-token' // This will fail auth, but let's see the error
            },
            body: JSON.stringify(requestData)
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        const responseText = await response.text();
        console.log('Response body:', responseText);
        
    } catch (error) {
        console.error('Error:', error);
    }
}

testApiRequest();



