const sequelize = require('./config/database');

async function checkChatTable() {
    try {
        console.log('Checking Chats table structure...');
        
        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');
        
        // Check Chats table structure
        const [columns] = await sequelize.query("DESCRIBE chats");
        console.log('\nChats table columns:');
        columns.forEach(col => {
            console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
        });
        
        // Check if there are any records
        const [countResult] = await sequelize.query("SELECT COUNT(*) as count FROM chats");
        console.log(`\nTotal chat records: ${countResult[0].count}`);
        
        // Check a few sample records
        if (countResult[0].count > 0) {
            const [samples] = await sequelize.query("SELECT * FROM chats LIMIT 3");
            console.log('\nSample chat records:');
            samples.forEach((chat, index) => {
                console.log(`Record ${index + 1}:`, {
                    id: chat.id,
                    senderId: chat.senderId,
                    receiverId: chat.receiverId,
                    message: chat.message ? chat.message.substring(0, 50) + '...' : 'NULL',
                    createdAt: chat.createdAt
                });
            });
        }
        
        // Check PsychologistPatients table structure
        console.log('\nPsychologistPatients table columns:');
        const [ppColumns] = await sequelize.query("DESCRIBE psychologistpatients");
        ppColumns.forEach(col => {
            console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
        });
        
        // Check if there are any psychologist-patient relationships
        const [ppCountResult] = await sequelize.query("SELECT COUNT(*) as count FROM psychologistpatients");
        console.log(`\nTotal psychologist-patient relations: ${ppCountResult[0].count}`);
        
        if (ppCountResult[0].count > 0) {
            const [ppSamples] = await sequelize.query("SELECT * FROM psychologistpatients LIMIT 3");
            console.log('\nSample psychologist-patient relations:');
            ppSamples.forEach((relation, index) => {
                console.log(`Relation ${index + 1}:`, {
                    id: relation.id,
                    psychologistId: relation.psychologistId,
                    studentId: relation.studentId,
                    createdAt: relation.createdAt
                });
            });
        }
        
    } catch (error) {
        console.error('❌ Error checking chat table:', error.message);
        console.error('Error stack:', error.stack);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

checkChatTable();




