const sequelize = require('./config/database');

async function cleanupSpecificTables() {
    try {
        console.log('🧹 Cleaning up Specific Tables...\n');

        // Step 1: Check current tables
        console.log('1. Current tables in database:');
        const tables = await sequelize.query('SHOW TABLES FROM student_mental_health');
        console.log(tables[0].map(t => Object.values(t)[0]));

        // Step 2: Check foreign key constraints for the problematic tables
        console.log('\n2. Checking foreign key constraints...');
        try {
            const constraints = await sequelize.query(`
                SELECT 
                    CONSTRAINT_NAME,
                    TABLE_NAME,
                    COLUMN_NAME,
                    REFERENCED_TABLE_NAME,
                    REFERENCED_COLUMN_NAME
                FROM information_schema.KEY_COLUMN_USAGE 
                WHERE REFERENCED_TABLE_SCHEMA = 'student_mental_health'
                AND REFERENCED_TABLE_NAME IN ('answers', 'assessments', 'questions')
            `);
            
            if (constraints[0].length > 0) {
                console.log('Foreign key constraints found:');
                constraints[0].forEach(constraint => {
                    console.log(`- ${constraint.TABLE_NAME}.${constraint.COLUMN_NAME} -> ${constraint.REFERENCED_TABLE_NAME}.${constraint.REFERENCED_COLUMN_NAME}`);
                });
            } else {
                console.log('No foreign key constraints found for these tables');
            }
        } catch (e) {
            console.log('Could not retrieve constraint information:', e.message);
        }

        // Step 3: Drop tables in correct order
        console.log('\n3. Dropping tables...');

        // First, try to drop the answers table (likely has foreign key references)
        try {
            await sequelize.query('DROP TABLE IF EXISTS answers');
            console.log('✅ Dropped answers table');
        } catch (e) {
            console.log('❌ Could not drop answers table:', e.message);
            
            // If it fails, try to identify what's referencing it
            try {
                const refs = await sequelize.query(`
                    SELECT TABLE_NAME, COLUMN_NAME 
                    FROM information_schema.KEY_COLUMN_USAGE 
                    WHERE REFERENCED_TABLE_SCHEMA = 'student_mental_health'
                    AND REFERENCED_TABLE_NAME = 'answers'
                `);
                if (refs[0].length > 0) {
                    console.log('Tables referencing answers:');
                    refs[0].forEach(ref => {
                        console.log(`- ${ref.TABLE_NAME}.${ref.COLUMN_NAME}`);
                    });
                }
            } catch (e2) {
                console.log('Could not check references');
            }
        }

        // Try to drop questions table
        try {
            await sequelize.query('DROP TABLE IF EXISTS questions');
            console.log('✅ Dropped questions table');
        } catch (e) {
            console.log('❌ Could not drop questions table:', e.message);
        }

        // Try to drop assessments table
        try {
            await sequelize.query('DROP TABLE IF EXISTS assessments');
            console.log('✅ Dropped assessments table');
        } catch (e) {
            console.log('❌ Could not drop assessments table:', e.message);
        }

        // Step 4: Verify final state
        console.log('\n4. Final table state:');
        const finalTables = await sequelize.query('SHOW TABLES FROM student_mental_health');
        console.log('Remaining tables:', finalTables[0].map(t => Object.values(t)[0]));

        console.log('\n🎉 Cleanup completed!');

    } catch (error) {
        console.error('❌ Error during cleanup:', error.message);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

cleanupSpecificTables();




