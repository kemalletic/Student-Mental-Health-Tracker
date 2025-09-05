const sequelize = require('./config/database');
const Chat = require('./models/Chat');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const { setupAssociations } = require('./config/associations');

async function testStudentChat() {
    try {
        console.log('🧪 Testing student chat functionality...\n');
        
        // Setup database connection and associations
        await sequelize.authenticate();
        setupAssociations();
        console.log('✅ Database connection and associations setup complete');
        
        // Test with student ID 2 (Tarik Coralic)
        const studentId = 2;
        console.log(`\n👨‍🎓 Testing student ID: ${studentId}`);
        
        // 1. Check if student exists
        const student = await User.findByPk(studentId);
        if (!student) {
            console.log('❌ Student not found');
            return;
        }
        console.log(`✅ Student found: ${student.firstName} ${student.lastName} (${student.role})`);
        
        // 2. Check psychologist relationship
        const psychologistRelation = await PsychologistPatient.findOne({
            where: { studentId: studentId },
            include: [{ model: User, as: 'psychologist', attributes: ['id', 'firstName', 'lastName', 'role'] }]
        });
        
        if (!psychologistRelation) {
            console.log('❌ No psychologist relationship found');
            return;
        }
        
        console.log(`✅ Psychologist relationship found:`);
        console.log(`   - Psychologist: ${psychologistRelation.psychologist.firstName} ${psychologistRelation.psychologist.lastName} (ID: ${psychologistRelation.psychologist.id})`);
        
        // 3. Check messages between student and psychologist
        const messages = await Chat.findAll({
            where: {
                [require('sequelize').Op.or]: [
                    { senderId: studentId, receiverId: psychologistRelation.psychologistId },
                    { senderId: psychologistRelation.psychologistId, receiverId: studentId }
                ]
            },
            order: [['createdAt', 'ASC']],
            include: [
                { model: User, as: 'sender', attributes: ['firstName', 'lastName'] },
                { model: User, as: 'receiver', attributes: ['firstName', 'lastName'] }
            ]
        });
        
        console.log(`\n💬 Messages found: ${messages.length}`);
        messages.forEach((msg, index) => {
            console.log(`   ${index + 1}. "${msg.message}"`);
            console.log(`      From: ${msg.sender.firstName} ${msg.sender.lastName}`);
            console.log(`      To: ${msg.receiver.firstName} ${msg.receiver.lastName}`);
            console.log(`      Time: ${msg.createdAt}`);
            console.log(`      Read: ${msg.isRead ? 'Yes' : 'No'}`);
        });
        
        // 4. Test the conversations endpoint logic
        console.log('\n🔍 Testing conversations endpoint logic...');
        
        // Simulate what the endpoint does
        const lastMessage = await Chat.findOne({
            where: {
                [require('sequelize').Op.or]: [
                    { senderId: studentId, receiverId: psychologistRelation.psychologistId },
                    { senderId: psychologistRelation.psychologistId, receiverId: studentId }
                ]
            },
            order: [['createdAt', 'DESC']]
        });
        
        const unreadCount = await Chat.count({
            where: {
                senderId: psychologistRelation.psychologistId,
                receiverId: studentId,
                isRead: false
            }
        });
        
        const conversation = {
            userId: psychologistRelation.psychologistId,
            firstName: psychologistRelation.psychologist.firstName,
            lastName: psychologistRelation.psychologist.lastName,
            email: psychologistRelation.psychologist.email,
            role: psychologistRelation.psychologist.role,
            lastMessage: lastMessage ? lastMessage.message : null,
            lastMessageTime: lastMessage ? lastMessage.createdAt : null,
            unreadCount: unreadCount
        };
        
        console.log('✅ Conversation object created:');
        console.log(JSON.stringify(conversation, null, 2));
        
        console.log('\n🎯 Student chat test complete!');
        console.log('\n📋 Summary:');
        console.log(`   - Student: ${student.firstName} ${student.lastName}`);
        console.log(`   - Psychologist: ${psychologistRelation.psychologist.firstName} ${psychologistRelation.psychologist.lastName}`);
        console.log(`   - Messages: ${messages.length}`);
        console.log(`   - Unread: ${unreadCount}`);
        
    } catch (error) {
        console.error('❌ Error testing student chat:', error);
        console.error('Stack:', error.stack);
    } finally {
        await sequelize.close();
    }
}

testStudentChat();




