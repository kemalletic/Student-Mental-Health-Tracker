const sequelize = require('./config/database');

async function checkTables() {
    try {
        console.log('Checking existing database tables...');
        
        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');
        
        // Get all tables
        const [tables] = await sequelize.query("SHOW TABLES");
        console.log('\nExisting tables:');
        tables.forEach(table => {
            console.log(`- ${Object.values(table)[0]}`);
        });
        
        // Check if specific tables exist
        const requiredTables = ['Users', 'Chats', 'PsychologistPatients'];
        console.log('\nChecking required tables:');
        
        for (const tableName of requiredTables) {
            const [result] = await sequelize.query(`SHOW TABLES LIKE '${tableName}'`);
            const exists = result.length > 0;
            console.log(`${exists ? '✅' : '❌'} ${tableName}: ${exists ? 'EXISTS' : 'MISSING'}`);
        }
        
    } catch (error) {
        console.error('❌ Error checking tables:', error.message);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

checkTables();




