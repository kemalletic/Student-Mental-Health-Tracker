const sequelize = require('./config/database');

async function addRemainingColumns() {
    try {
        console.log('Adding remaining columns to assessment_answers...');
        
        // Add isFlagged column
        await sequelize.query(`
            ALTER TABLE assessment_answers 
            ADD COLUMN isFlagged BOOLEAN DEFAULT FALSE COMMENT 'Flagged by psychologist for review'
        `);
        console.log('✅ Added isFlagged column');
        
        // Add flagReason column
        await sequelize.query(`
            ALTER TABLE assessment_answers 
            ADD COLUMN flagReason TEXT COMMENT 'Reason for flagging the answer'
        `);
        console.log('✅ Added flagReason column');
        
        console.log('🎉 All remaining columns added successfully!');
        
    } catch (error) {
        console.error('Error adding columns:', error);
    } finally {
        await sequelize.close();
    }
}

addRemainingColumns();



