const sequelize = require('./config/database');

async function checkDatabaseStructure() {
    try {
        console.log('Checking database structure...');
        
        // Check if tables exist
        const [results] = await sequelize.query("SHOW TABLES LIKE 'assessments'");
        console.log('Assessments table exists:', results.length > 0);
        
        if (results.length > 0) {
            // Check table structure
            const [columns] = await sequelize.query("DESCRIBE assessments");
            console.log('\nAssessments table columns:');
            columns.forEach(col => {
                console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
            });
        }
        
        const [questionResults] = await sequelize.query("SHOW TABLES LIKE 'assessment_questions'");
        console.log('\nAssessment_questions table exists:', questionResults.length > 0);
        
        if (questionResults.length > 0) {
            const [questionColumns] = await sequelize.query("DESCRIBE assessment_questions");
            console.log('\nAssessment_questions table columns:');
            questionColumns.forEach(col => {
                console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
            });
        }
        
        const [answerResults] = await sequelize.query("SHOW TABLES LIKE 'assessment_answers'");
        console.log('\nAssessment_answers table exists:', answerResults.length > 0);
        
        if (answerResults.length > 0) {
            const [answerColumns] = await sequelize.query("DESCRIBE assessment_answers");
            console.log('\nAssessment_answers table columns:');
            answerColumns.forEach(col => {
                console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
            });
        }
        
    } catch (error) {
        console.error('Error checking database structure:', error);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

checkDatabaseStructure(); 