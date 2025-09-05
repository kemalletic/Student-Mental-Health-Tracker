const sequelize = require('./config/database');
const Chat = require('./models/Chat');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const { setupAssociations } = require('./config/associations');

async function checkChatSystem() {
    try {
        console.log('🔍 Checking entire chat system...\n');
        
        // 1. Test database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');
        
        // 2. Setup associations
        setupAssociations();
        console.log('✅ Associations setup complete');
        
        // 3. Check if Chat table exists and has right structure
        console.log('\n📋 Checking Chat table...');
        try {
            const [columns] = await sequelize.query("DESCRIBE chats");
            console.log('✅ Chat table exists with columns:');
            columns.forEach(col => {
                console.log(`   - ${col.Field}: ${col.Type}`);
            });
        } catch (error) {
            console.log('❌ Chat table missing or error:', error.message);
            return;
        }
        
        // 4. Check if there are any chat messages
        const chatCount = await Chat.count();
        console.log(`\n💬 Chat messages in database: ${chatCount}`);
        
        if (chatCount > 0) {
            const messages = await Chat.findAll({
                limit: 3,
                order: [['createdAt', 'DESC']]
            });
            console.log('\n📝 Recent messages:');
            messages.forEach(msg => {
                console.log(`   - ID ${msg.id}: "${msg.message}" (${msg.senderId} → ${msg.receiverId})`);
            });
        }
        
        // 5. Check psychologist-patient relationships
        console.log('\n👥 Checking psychologist-patient relationships...');
        const relations = await PsychologistPatient.findAll({
            include: [
                { model: User, as: 'psychologist', attributes: ['id', 'firstName', 'lastName'] },
                { model: User, as: 'student', attributes: ['id', 'firstName', 'lastName'] }
            ]
        });
        
        console.log(`✅ Found ${relations.length} relationships:`);
        relations.forEach(rel => {
            console.log(`   - Psychologist: ${rel.psychologist.firstName} ${rel.psychologist.lastName} (ID: ${rel.psychologist.id})`);
            console.log(`   - Student: ${rel.student.firstName} ${rel.student.lastName} (ID: ${rel.student.id})`);
        });
        
        // 6. Test Chat model associations
        console.log('\n🔗 Testing Chat model associations...');
        try {
            const testMessage = await Chat.findOne({
                include: [
                    { model: User, as: 'sender', attributes: ['firstName', 'lastName'] },
                    { model: User, as: 'receiver', attributes: ['firstName', 'lastName'] }
                ]
            });
            
            if (testMessage) {
                console.log('✅ Chat associations working:');
                console.log(`   - Sender: ${testMessage.sender.firstName} ${testMessage.sender.lastName}`);
                console.log(`   - Receiver: ${testMessage.receiver.firstName} ${testMessage.receiver.lastName}`);
            } else {
                console.log('ℹ️ No messages to test associations');
            }
        } catch (error) {
            console.log('❌ Chat associations error:', error.message);
        }
        
        // 7. Test specific user conversations
        console.log('\n🧪 Testing specific user conversations...');
        const studentId = 2; // Tarik Coralic
        const psychologistId = 3; // Cok Cok
        
        // Test student's psychologist
        const studentRelation = await PsychologistPatient.findOne({
            where: { studentId: studentId },
            include: [{ model: User, as: 'psychologist', attributes: ['id', 'firstName', 'lastName'] }]
        });
        
        if (studentRelation) {
            console.log(`✅ Student ${studentId} has psychologist: ${studentRelation.psychologist.firstName} ${studentRelation.psychologist.lastName}`);
            
            // Test messages between them
            const messages = await Chat.findAll({
                where: {
                    [require('sequelize').Op.or]: [
                        { senderId: studentId, receiverId: psychologistId },
                        { senderId: psychologistId, receiverId: studentId }
                    ]
                },
                order: [['createdAt', 'ASC']]
            });
            
            console.log(`✅ Found ${messages.length} messages between student and psychologist`);
        } else {
            console.log('❌ Student has no psychologist relationship');
        }
        
        console.log('\n🎯 Chat system check complete!');
        
    } catch (error) {
        console.error('❌ Error checking chat system:', error);
        console.error('Stack:', error.stack);
    } finally {
        await sequelize.close();
    }
}

checkChatSystem();




