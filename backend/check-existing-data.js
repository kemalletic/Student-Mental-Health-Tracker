const sequelize = require('./config/database');

async function checkExistingData() {
    try {
        console.log('Checking existing assessment data...');
        
        // Check existing assessments
        const [assessments] = await sequelize.query("SELECT * FROM assessments LIMIT 5");
        console.log('\nExisting assessments:', assessments.length);
        assessments.forEach(assessment => {
            console.log(`- ID: ${assessment.id}, Type: ${assessment.type}, Student: ${assessment.studentId}, Score: ${assessment.score}`);
        });
        
        // Check existing questions
        const [questions] = await sequelize.query("SELECT * FROM assessment_questions LIMIT 5");
        console.log('\nExisting questions:', questions.length);
        questions.forEach(question => {
            console.log(`- ID: ${question.id}, Assessment: ${question.assessmentId}, Text: ${question.questionText.substring(0, 50)}...`);
        });
        
        // Check if we should migrate or create new
        if (assessments.length > 0) {
            console.log('\n⚠️  Existing data found! We have two options:');
            console.log('1. Migrate existing data to new structure');
            console.log('2. Create new tables with different names');
            console.log('\nRecommendation: Create new tables to avoid data loss');
        } else {
            console.log('\n✅ No existing data found. Safe to recreate tables.');
        }
        
    } catch (error) {
        console.error('Error checking existing data:', error);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

checkExistingData(); 