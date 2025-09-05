const sequelize = require('./config/database');

async function checkCallRequestsTable() {
    try {
        console.log('🔍 Checking call_requests table...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Check if the table exists
        const [results] = await sequelize.query("SHOW TABLES LIKE 'call_requests'");
        if (results.length === 0) {
            console.log('❌ call_requests table does not exist!');
            return;
        }
        console.log('✅ call_requests table exists');

        // Check table structure
        const [columns] = await sequelize.query("DESCRIBE call_requests");
        console.log('\n📋 Table structure:');
        columns.forEach(col => {
            console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Key ? `(${col.Key})` : ''}`);
        });

        // Check all records in the table
        const [records] = await sequelize.query("SELECT * FROM call_requests ORDER BY createdAt DESC LIMIT 10");
        console.log(`\n📊 Recent records (${records.length}):`);
        records.forEach(record => {
            console.log(`   - ID: ${record.id}, CallID: ${record.callId}`);
            console.log(`     Student: ${record.studentId}, Psychologist: ${record.psychologistId}`);
            console.log(`     Status: ${record.status}, Created: ${record.createdAt}`);
            console.log('');
        });

        // Check specifically for pending calls
        const [pendingCalls] = await sequelize.query("SELECT * FROM call_requests WHERE status = 'pending'");
        console.log(`\n⏳ Pending calls: ${pendingCalls.length}`);
        pendingCalls.forEach(call => {
            console.log(`   - ${call.callId} (Student: ${call.studentId}, Psychologist: ${call.psychologistId})`);
        });

        // Check for calls between Tarik (2) and Cokk Cok (3)
        const [tarikCalls] = await sequelize.query(`
            SELECT * FROM call_requests 
            WHERE studentId = 2 AND psychologistId = 3 
            ORDER BY createdAt DESC 
            LIMIT 5
        `);
        console.log(`\n👨‍🎓 Tarik's calls with Cokk Cok: ${tarikCalls.length}`);
        tarikCalls.forEach(call => {
            console.log(`   - ${call.status.toUpperCase()}: ${call.callId} (${call.createdAt})`);
        });

    } catch (error) {
        console.error('❌ Check failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

checkCallRequestsTable();
