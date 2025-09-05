const sequelize = require('./config/database');

async function fixAssessmentAnswersTable() {
    try {
        console.log('Fixing assessment_answers table...');
        
        // Check if columns already exist
        const [columns] = await sequelize.query(`
            SELECT COLUMN_NAME 
            FROM information_schema.COLUMNS 
            WHERE TABLE_SCHEMA = 'student_mental_health' 
            AND TABLE_NAME = 'assessment_answers'
        `);
        
        const existingColumns = columns.map(col => col.COLUMN_NAME);
        console.log('Existing columns:', existingColumns);
        
        // Add isFlagged column if it doesn't exist
        if (!existingColumns.includes('isFlagged')) {
            await sequelize.query(`
                ALTER TABLE assessment_answers 
                ADD COLUMN isFlagged BOOLEAN DEFAULT FALSE COMMENT 'Flagged by psychologist for review'
            `);
            console.log('✅ Added isFlagged column');
        } else {
            console.log('✅ isFlagged column already exists');
        }
        
        // Add flagReason column if it doesn't exist
        if (!existingColumns.includes('flagReason')) {
            await sequelize.query(`
                ALTER TABLE assessment_answers 
                ADD COLUMN flagReason TEXT COMMENT 'Reason for flagging the answer'
            `);
            console.log('✅ Added flagReason column');
        } else {
            console.log('✅ flagReason column already exists');
        }
        
        // Add riskScore column if it doesn't exist
        if (!existingColumns.includes('riskScore')) {
            await sequelize.query(`
                ALTER TABLE assessment_answers 
                ADD COLUMN riskScore INT COMMENT 'Calculated risk score for this answer'
            `);
            console.log('✅ Added riskScore column');
        } else {
            console.log('✅ riskScore column already exists');
        }
        
        console.log('\n🎉 Assessment_answers table fixed successfully!');
        
    } catch (error) {
        console.error('Error fixing table:', error);
    } finally {
        await sequelize.close();
    }
}

fixAssessmentAnswersTable();



