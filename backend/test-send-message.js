const sequelize = require('./config/database');
const Chat = require('./models/Chat');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const { setupAssociations } = require('./config/associations');

async function testSendMessage() {
    try {
        console.log('Testing chat message sending...');
        
        // Setup database connection and associations
        await sequelize.authenticate();
        setupAssociations();
        console.log('✅ Database connection and associations setup complete');
        
        // Test sending a message from psychologist (ID 3) to student (ID 2)
        const psychologistId = 3;
        const studentId = 2;
        
        console.log(`\nSending message from psychologist ${psychologistId} to student ${studentId}...`);
        
        // Create a test message
        const testMessage = await Chat.create({
            senderId: psychologistId,
            receiverId: studentId,
            message: 'Hello! This is a test message from your psychologist. How are you feeling today?',
            messageType: 'text',
            isRead: false
        });
        
        console.log('✅ Message sent successfully!');
        console.log('Message details:', {
            id: testMessage.id,
            senderId: testMessage.senderId,
            receiverId: testMessage.receiverId,
            message: testMessage.message,
            createdAt: testMessage.createdAt
        });
        
        // Verify the message was saved
        const savedMessage = await Chat.findByPk(testMessage.id);
        console.log('✅ Message verified in database:', !!savedMessage);
        
        // Check total messages now
        const totalMessages = await Chat.count();
        console.log(`Total chat messages in database: ${totalMessages}`);
        
        // Test fetching messages between these users
        const messages = await Chat.findAll({
            where: {
                [require('sequelize').Op.or]: [
                    { senderId: psychologistId, receiverId: studentId },
                    { senderId: studentId, receiverId: psychologistId }
                ]
            },
            order: [['createdAt', 'ASC']]
        });
        
        console.log(`✅ Found ${messages.length} messages between psychologist and student`);
        messages.forEach((msg, index) => {
            console.log(`Message ${index + 1}:`, {
                id: msg.id,
                senderId: msg.senderId,
                receiverId: msg.receiverId,
                message: msg.message.substring(0, 50) + '...',
                createdAt: msg.createdAt
            });
        });
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Error stack:', error.stack);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

testSendMessage();




