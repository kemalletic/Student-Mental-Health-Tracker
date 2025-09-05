const sequelize = require('./config/database');
const Chat = require('./models/Chat');
const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');
const { setupAssociations } = require('./config/associations');

async function testChatQuery() {
    try {
        console.log('Testing the exact chat query that\'s failing...');
        
        // Setup database connection and associations
        await sequelize.authenticate();
        setupAssociations();
        console.log('✅ Database connection and associations setup complete');
        
        const testUserId = 3; // Your user ID from the error logs
        console.log(`\nTesting for psychologist ID: ${testUserId}`);
        
        // Test 1: Basic PsychologistPatient query
        console.log('\n1. Testing PsychologistPatient.findAll...');
        try {
            const studentRelations = await PsychologistPatient.findAll({
                where: { psychologistId: testUserId },
                include: [{
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'role']
                }]
            });
            
            console.log(`✅ Found ${studentRelations.length} student relations`);
            
            if (studentRelations.length > 0) {
                console.log('First relation:', {
                    studentId: studentRelations[0].studentId,
                    psychologistId: studentRelations[0].psychologistId,
                    student: studentRelations[0].student
                });
            }
        } catch (error) {
            console.error('❌ PsychologistPatient query failed:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        // Test 2: Chat query for last message
        console.log('\n2. Testing Chat.findOne for last message...');
        try {
            if (studentRelations && studentRelations.length > 0) {
                const relation = studentRelations[0];
                const lastMessage = await Chat.findOne({
                    where: {
                        [sequelize.Op.or]: [
                            { senderId: testUserId, receiverId: relation.studentId },
                            { senderId: relation.studentId, receiverId: testUserId }
                        ]
                    },
                    order: [['createdAt', 'DESC']]
                });
                
                console.log(`✅ Last message query successful - found: ${!!lastMessage}`);
                if (lastMessage) {
                    console.log('Last message:', {
                        id: lastMessage.id,
                        message: lastMessage.message.substring(0, 50) + '...',
                        createdAt: lastMessage.createdAt
                    });
                }
            }
        } catch (error) {
            console.error('❌ Chat query failed:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        // Test 3: Unread count query
        console.log('\n3. Testing unread count query...');
        try {
            if (studentRelations && studentRelations.length > 0) {
                const relation = studentRelations[0];
                const unreadCount = await Chat.count({
                    where: {
                        senderId: relation.studentId,
                        receiverId: testUserId,
                        isRead: false
                    }
                });
                
                console.log(`✅ Unread count query successful - count: ${unreadCount}`);
            }
        } catch (error) {
            console.error('❌ Unread count query failed:', error.message);
            console.error('Error stack:', error.stack);
        }
        
        // Test 4: Full conversation building
        console.log('\n4. Testing full conversation building...');
        try {
            const conversations = [];
            
            for (const relation of studentRelations) {
                const lastMessage = await Chat.findOne({
                    where: {
                        [sequelize.Op.or]: [
                            { senderId: testUserId, receiverId: relation.studentId },
                            { senderId: relation.studentId, receiverId: testUserId }
                        ]
                    },
                    order: [['createdAt', 'DESC']]
                });

                const unreadCount = await Chat.count({
                    where: {
                        senderId: relation.studentId,
                        receiverId: testUserId,
                        isRead: false
                    }
                });

                conversations.push({
                    userId: relation.studentId,
                    firstName: relation.student.firstName,
                    lastName: relation.student.lastName,
                    email: relation.student.email,
                    role: relation.student.role,
                    lastMessage: lastMessage ? lastMessage.message : null,
                    lastMessageTime: lastMessage ? lastMessage.createdAt : null,
                    unreadCount: unreadCount
                });
            }
            
            console.log(`✅ Conversation building successful - ${conversations.length} conversations`);
            console.log('Conversations:', conversations);
            
        } catch (error) {
            console.error('❌ Conversation building failed:', error.message);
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

testChatQuery();




