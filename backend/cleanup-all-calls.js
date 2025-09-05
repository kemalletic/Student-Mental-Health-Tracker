const sequelize = require('./config/database');

async function cleanupAllCalls() {
    try {
        console.log('🧹 Cleaning up ALL call requests...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Get count of all calls before cleanup
        const [allCallsBefore] = await sequelize.query("SELECT COUNT(*) as count FROM call_requests");
        console.log(`📊 Total calls before cleanup: ${allCallsBefore[0].count}`);

        // Get count of pending calls
        const [pendingCalls] = await sequelize.query("SELECT COUNT(*) as count FROM call_requests WHERE status = 'pending'");
        console.log(`⏳ Pending calls: ${pendingCalls[0].count}`);

        // Show recent calls before cleanup
        const [recentCalls] = await sequelize.query(`
            SELECT id, callId, studentId, psychologistId, status, createdAt 
            FROM call_requests 
            ORDER BY createdAt DESC 
            LIMIT 10
        `);
        
        console.log(`\n📞 Recent calls before cleanup:`);
        recentCalls.forEach(call => {
            console.log(`   - ${call.status.toUpperCase()}: ${call.callId} (Student: ${call.studentId}, Psychologist: ${call.psychologistId})`);
        });

        // Clean up all calls
        console.log(`\n🧹 Cleaning up all call requests...`);
        
        // Option 1: Delete all calls (complete cleanup)
        const [deleteResult] = await sequelize.query("DELETE FROM call_requests");
        console.log(`✅ Deleted all call requests`);

        // Option 2: Alternative - just mark all as missed (uncomment if you prefer this)
        // const [updateResult] = await sequelize.query(`
        //     UPDATE call_requests 
        //     SET status = 'missed', endedAt = NOW() 
        //     WHERE status = 'pending'
        // `);
        // console.log(`✅ Marked all pending calls as missed`);

        // Verify cleanup
        const [allCallsAfter] = await sequelize.query("SELECT COUNT(*) as count FROM call_requests");
        console.log(`📊 Total calls after cleanup: ${allCallsAfter[0].count}`);

        console.log(`\n🎉 Call requests table cleaned up successfully!`);
        console.log(`💡 You can now test the call system without any pending call conflicts.`);

    } catch (error) {
        console.error('❌ Cleanup failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

cleanupAllCalls();
