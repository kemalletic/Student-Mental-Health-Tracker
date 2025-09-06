const User = require('./models/User');

async function checkUser() {
    try {
        console.log('🔍 Checking user with ID 3...');
        
        const user = await User.findByPk(3);
        if (user) {
            console.log('✅ User found:', {
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                userType: user.userType
            });
        } else {
            console.log('❌ User with ID 3 not found');
        }
        
        // Also check all users
        const allUsers = await User.findAll({
            attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'userType']
        });
        console.log('📋 All users:', allUsers.map(u => ({
            id: u.id,
            name: `${u.firstName} ${u.lastName}`,
            role: u.role,
            userType: u.userType
        })));
        
    } catch (error) {
        console.error('❌ Error checking user:', error);
    } finally {
        process.exit();
    }
}

checkUser();
