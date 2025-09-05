const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const Question = require('./models/Question');
const User = require('./models/User');

async function testAssessmentCreation() {
    try {
        console.log('Testing assessment creation...');
        
        // Test 1: Check if we can find a psychologist and student
        const psychologist = await User.findOne({ where: { role: 'psychologist' } });
        const student = await User.findOne({ where: { role: 'student' } });
        
        console.log('Psychologist found:', psychologist ? psychologist.id : 'None');
        console.log('Student found:', student ? student.id : 'None');
        
        if (!psychologist || !student) {
            console.log('❌ Missing required users');
            return;
        }
        
        // Test 2: Try to create an assessment
        console.log('\nTrying to create assessment...');
        const assessment = await Assessment.create({
            studentId: student.id,
            psychologistId: psychologist.id,
            title: 'Test Assessment',
            description: 'Test description',
            status: 'active'
        });
        
        console.log('✅ Assessment created successfully:', assessment.id);
        
        // Test 3: Try to create a question
        console.log('\nTrying to create question...');
        const question = await Question.create({
            assessmentId: assessment.id,
            type: 'scale',
            questionText: 'Test question',
            order: 1,
            isRequired: true,
            scaleMin: 1,
            scaleMax: 5,
            riskWeight: 1,
            criticalThreshold: 5
        });
        
        console.log('✅ Question created successfully:', question.id);
        
        // Clean up
        await question.destroy();
        await assessment.destroy();
        console.log('\n✅ Test completed successfully');
        
    } catch (error) {
        console.error('❌ Error during test:', error);
        console.error('Error details:', {
            name: error.name,
            message: error.message,
            sql: error.sql
        });
    } finally {
        await sequelize.close();
    }
}

testAssessmentCreation();



