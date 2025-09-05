const jwt = require('jsonwebtoken');

// Test the authentication middleware logic
function testAuthMiddleware() {
    console.log('🔐 Testing authentication middleware...\n');
    
    // Simulate a user object like what's stored in localStorage
    const testUser = {
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@student.com',
        role: 'student'
    };
    
    console.log('Test user object:', testUser);
    
    // Create the token like the frontend does
    const token = Buffer.from(JSON.stringify(testUser)).toString('base64');
    console.log('Generated token:', token);
    
    // Simulate the middleware logic
    const authHeader = `Bearer ${token}`;
    console.log('Auth header:', authHeader);
    
    const tokenFromHeader = authHeader && authHeader.split(' ')[1];
    console.log('Extracted token:', tokenFromHeader);
    
    if (!tokenFromHeader) {
        console.log('❌ No token found');
        return;
    }
    
    try {
        // Try to decode the token
        const decoded = Buffer.from(tokenFromHeader, 'base64').toString('utf-8');
        const user = JSON.parse(decoded);
        console.log('✅ Successfully decoded user:', user);
        console.log('User ID:', user.id);
        console.log('User role:', user.role);
        
        // Check if it's a student
        if (user.role === 'student') {
            console.log('✅ User is a student - access granted');
        } else {
            console.log('❌ User is not a student - access denied');
        }
        
    } catch (error) {
        console.error('❌ Error decoding token:', error);
    }
}

testAuthMiddleware();
