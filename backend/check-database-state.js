const sequelize = require('./config/database');

async function checkDatabaseState() {
    try {
        console.log('🔍 Checking Database State...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Check all calls in the database
        const [allCalls] = await sequelize.query("SELECT * FROM call_requests ORDER BY createdAt DESC");
        console.log(`📊 Total calls in database: ${allCalls.length}`);

        if (allCalls.length > 0) {
            console.log('\n📞 All calls in database:');
            allCalls.forEach(call => {
                console.log(`   - ID: ${call.id}, CallID: ${call.callId}`);
                console.log(`     Student: ${call.studentId}, Psychologist: ${call.psychologistId}`);
                console.log(`     Status: ${call.status}, Created: ${call.createdAt}`);
                console.log('');
            });
        }

        // Check specifically for pending calls
        const [pendingCalls] = await sequelize.query("SELECT * FROM call_requests WHERE status = 'pending'");
        console.log(`⏳ Pending calls: ${pendingCalls.length}`);
        
        if (pendingCalls.length > 0) {
            console.log('\n🚨 PENDING CALLS FOUND:');
            pendingCalls.forEach(call => {
                console.log(`   - ${call.callId} (Student: ${call.studentId}, Psychologist: ${call.psychologistId})`);
            });
        }

        // Check for calls between Tarik (2) and Cokk Cok (3)
        const [tarikCalls] = await sequelize.query(`
            SELECT * FROM call_requests 
            WHERE studentId = 2 AND psychologistId = 3 
            ORDER BY createdAt DESC
        `);
        console.log(`\n👨‍🎓 Tarik's calls with Cokk Cok: ${tarikCalls.length}`);
        tarikCalls.forEach(call => {
            console.log(`   - ${call.status.toUpperCase()}: ${call.callId} (${call.createdAt})`);
        });

        // If there are pending calls, clean them up
        if (pendingCalls.length > 0) {
            console.log('\n🧹 Cleaning up pending calls...');
            await sequelize.query("UPDATE call_requests SET status = 'missed', endedAt = NOW() WHERE status = 'pending'");
            console.log(`✅ Marked ${pendingCalls.length} pending calls as missed`);
        }

    } catch (error) {
        console.error('❌ Check failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

checkDatabaseState();
