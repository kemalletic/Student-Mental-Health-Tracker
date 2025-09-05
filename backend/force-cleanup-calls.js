const sequelize = require('./config/database');
const CallRequest = require('./models/CallRequest');

async function forceCleanupCalls() {
    try {
        console.log('🧹 Force cleaning up ALL pending calls...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Find ALL pending calls (including any that might be missed)
        const pendingCalls = await CallRequest.findAll({
            where: { 
                status: 'pending'
            },
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt']
        });

        console.log(`📞 Found ${pendingCalls.length} pending calls in database:`);
        pendingCalls.forEach(call => {
            console.log(`   - Call ID: ${call.callId}`);
            console.log(`     Student: ${call.studentId}, Psychologist: ${call.psychologistId}`);
            console.log(`     Status: ${call.status}, Created: ${call.createdAt}`);
            console.log('');
        });

        if (pendingCalls.length > 0) {
            // Force update ALL pending calls to missed
            const result = await CallRequest.update(
                { 
                    status: 'missed',
                    endedAt: new Date()
                },
                { 
                    where: { status: 'pending' } 
                }
            );

            console.log(`✅ Updated ${result[0]} pending calls to 'missed' status`);
        } else {
            console.log('✅ No pending calls found');
        }

        // Also check for any calls that might be stuck
        const recentCalls = await CallRequest.findAll({
            where: {
                studentId: 2, // Tarik Coralic
                psychologistId: 3 // Cokk Cok
            },
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        console.log(`\n📊 Recent calls for Tarik (Student 2) and Cokk Cok (Psychologist 3):`);
        recentCalls.forEach(call => {
            console.log(`   - ${call.status.toUpperCase()}: ${call.callId} (Created: ${call.createdAt})`);
        });

        // Check if there are any calls created in the last minute that might be pending
        const oneMinuteAgo = new Date(Date.now() - 60000);
        const recentPendingCalls = await CallRequest.findAll({
            where: {
                status: 'pending',
                createdAt: {
                    [sequelize.Sequelize.Op.gte]: oneMinuteAgo
                }
            }
        });

        if (recentPendingCalls.length > 0) {
            console.log(`\n⚠️  Found ${recentPendingCalls.length} recent pending calls (last minute):`);
            recentPendingCalls.forEach(call => {
                console.log(`   - ${call.callId} (Created: ${call.createdAt})`);
            });
            
            // Clean these up too
            await CallRequest.update(
                { 
                    status: 'missed',
                    endedAt: new Date()
                },
                { 
                    where: {
                        status: 'pending',
                        createdAt: {
                            [sequelize.Sequelize.Op.gte]: oneMinuteAgo
                        }
                    }
                }
            );
            console.log(`✅ Cleaned up recent pending calls`);
        }

    } catch (error) {
        console.error('❌ Force cleanup failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

forceCleanupCalls();
