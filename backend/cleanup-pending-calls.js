const sequelize = require('./config/database');
const CallRequest = require('./models/CallRequest');

async function cleanupPendingCalls() {
    try {
        console.log('🧹 Cleaning up pending calls...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Find all pending calls
        const pendingCalls = await CallRequest.findAll({
            where: { status: 'pending' },
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt']
        });

        console.log(`📞 Found ${pendingCalls.length} pending calls:`);
        pendingCalls.forEach(call => {
            console.log(`   - Call ID: ${call.callId}`);
            console.log(`     Student: ${call.studentId}, Psychologist: ${call.psychologistId}`);
            console.log(`     Created: ${call.createdAt}`);
            console.log('');
        });

        if (pendingCalls.length > 0) {
            // Mark all pending calls as missed
            await CallRequest.update(
                { 
                    status: 'missed',
                    endedAt: new Date()
                },
                { 
                    where: { status: 'pending' } 
                }
            );

            console.log(`✅ Marked ${pendingCalls.length} pending calls as 'missed'`);
        } else {
            console.log('✅ No pending calls found');
        }

        // Show current call status
        const allCalls = await CallRequest.findAll({
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: 10
        });

        console.log(`\n📊 Recent calls (${allCalls.length}):`);
        allCalls.forEach(call => {
            console.log(`   - ${call.status.toUpperCase()}: ${call.callId} (Student: ${call.studentId}, Psychologist: ${call.psychologistId})`);
        });

    } catch (error) {
        console.error('❌ Cleanup failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

cleanupPendingCalls();
