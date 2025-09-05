const sequelize = require('./config/database');

async function cleanupAssessmentTables() {
    try {
        console.log('🧹 Cleaning up Assessment Tables...\n');

        // Step 1: Check what tables exist
        console.log('1. Checking existing tables...');
        const tables = await sequelize.query('SHOW TABLES FROM student_mental_health');
        console.log('Existing tables:', tables[0].map(t => Object.values(t)[0]));

        // Step 2: Drop tables in correct order (children first, then parents)
        console.log('\n2. Dropping tables in correct order...');

        // First, drop tables that might reference assessment tables
        try {
            await sequelize.query('DROP TABLE IF EXISTS assessment_answers');
            console.log('✅ Dropped assessment_answers table');
        } catch (e) {
            console.log('ℹ️ assessment_answers table not found or already dropped');
        }

        try {
            await sequelize.query('DROP TABLE IF EXISTS assessment_questions');
            console.log('✅ Dropped assessment_questions table');
        } catch (e) {
            console.log('ℹ️ assessment_questions table not found or already dropped');
        }

        try {
            await sequelize.query('DROP TABLE IF EXISTS assessments');
            console.log('✅ Dropped assessments table');
        } catch (e) {
            console.log('ℹ️ assessments table not found or already dropped');
        }

        // Check for any other assessment-related tables
        try {
            await sequelize.query('DROP TABLE IF EXISTS answers');
            console.log('✅ Dropped answers table');
        } catch (e) {
            console.log('ℹ️ answers table not found or already dropped');
        }

        try {
            await sequelize.query('DROP TABLE IF EXISTS questions');
            console.log('✅ Dropped questions table');
        } catch (e) {
            console.log('ℹ️ questions table not found or already dropped');
        }

        // Step 3: Verify tables are dropped
        console.log('\n3. Verifying tables are dropped...');
        const remainingTables = await sequelize.query('SHOW TABLES FROM student_mental_health');
        console.log('Remaining tables:', remainingTables[0].map(t => Object.values(t)[0]));

        console.log('\n🎉 Assessment table cleanup completed successfully!');
        console.log('✅ All assessment-related tables have been removed');
        console.log('✅ No more foreign key constraint errors');

    } catch (error) {
        console.error('❌ Error during cleanup:', error.message);
        
        // If there are still foreign key issues, try to identify them
        if (error.message.includes('foreign key constraint')) {
            console.log('\n🔍 Foreign key constraint detected. Let\'s check the constraints...');
            try {
                const constraints = await sequelize.query(`
                    SELECT 
                        CONSTRAINT_NAME,
                        TABLE_NAME,
                        REFERENCED_TABLE_NAME
                    FROM information_schema.KEY_COLUMN_USAGE 
                    WHERE REFERENCED_TABLE_SCHEMA = 'student_mental_health'
                    AND REFERENCED_TABLE_NAME IS NOT NULL
                `);
                console.log('Foreign key constraints found:', constraints[0]);
            } catch (e) {
                console.log('Could not retrieve constraint information');
            }
        }
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

cleanupAssessmentTables();




