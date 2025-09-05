const sequelize = require('./config/database');
const Chat = require('./models/Chat');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const { setupAssociations } = require('./config/associations');

async function testChatEndpoint() {
    try {
        console.log('Testing chat endpoint functionality...');
        
        // Test database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');
        
        // Setup associations
        setupAssociations();
        console.log('✅ Associations setup complete');
        
        // Check if tables exist
        const [tables] = await sequelize.query("SHOW TABLES");
        console.log('Available tables:', tables.map(t => Object.values(t)[0]));
        
        // Test User model
        try {
            const userCount = await User.count();
            console.log(`✅ User model working - ${userCount} users found`);
        } catch (error) {
            console.error('❌ User model error:', error.message);
        }
        
        // Test PsychologistPatient model
        try {
            const relationCount = await PsychologistPatient.count();
            console.log(`✅ PsychologistPatient model working - ${relationCount} relations found`);
        } catch (error) {
            console.error('❌ PsychologistPatient model error:', error.message);
        }
        
        // Test Chat model
        try {
            const chatCount = await Chat.count();
            console.log(`✅ Chat model working - ${chatCount} messages found`);
        } catch (error) {
            console.error('❌ Chat model error:', error.message);
        }
        
        // Test specific query that's failing in the endpoint
        try {
            const testUserId = 3; // The user ID from your error logs
            console.log(`\nTesting conversation query for user ID: ${testUserId}`);
            
            // Test the exact query from the chat route
            const studentRelations = await PsychologistPatient.findAll({
                where: { psychologistId: testUserId },
                include: [{
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'role']
                }]
            });
            
            console.log(`✅ PsychologistPatient query successful - ${studentRelations.length} relations found`);
            
            if (studentRelations.length > 0) {
                console.log('First relation:', {
                    studentId: studentRelations[0].studentId,
                    psychologistId: studentRelations[0].psychologistId,
                    student: studentRelations[0].student
                });
            }
            
        } catch (error) {
            console.error('❌ PsychologistPatient query error:', error.message);
            console.error('Error stack:', error.stack);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Error stack:', error.stack);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

testChatEndpoint();




