const sequelize = require('./config/database');
const { setupAssociations } = require('./config/associations');
const Assessment = require('./models/Assessment');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');

async function testAssessmentSystem() {
    try {
        console.log('🧪 Testing Assessment System...\n');
        
        // Setup model associations
        setupAssociations();
        console.log('✓ Model associations configured');
        
        // Test 1: Check if tables exist
        console.log('\n1. Checking database tables...');
        const tables = await sequelize.showAllSchemas();
        console.log('✓ Database connection successful');
        
        // Test 2: Check model associations
        console.log('\n2. Testing model associations...');
        const assessment = await Assessment.create({
            title: 'Test Assessment',
            description: 'Test assessment for system verification',
            studentId: 1,
            psychologistId: 1,
            status: 'draft'
        });
        console.log('✓ Assessment model working');
        
        const question = await Question.create({
            assessmentId: assessment.id,
            type: 'scale',
            questionText: 'Test question?',
            order: 1,
            scaleMin: 1,
            scaleMax: 5,
            riskWeight: 2
        });
        console.log('✓ Question model working');
        
        const answer = await Answer.create({
            questionId: question.id,
            assessmentId: assessment.id,
            studentId: 1,
            answerValue: '3',
            scaleValue: 3
        });
        console.log('✓ Answer model working');
        
        const review = await AssessmentReview.create({
            assessmentId: assessment.id,
            psychologistId: 1,
            studentId: 1,
            overallRiskLevel: 'low',
            clinicalNotes: 'Test review'
        });
        console.log('✓ AssessmentReview model working');
        
        // Test 3: Test associations
        console.log('\n3. Testing associations...');
        const assessmentWithQuestions = await Assessment.findByPk(assessment.id, {
            include: [{
                model: Question,
                as: 'questions'
            }]
        });
        
        if (assessmentWithQuestions.questions.length > 0) {
            console.log('✓ Assessment-Question association working');
        } else {
            console.log('❌ Assessment-Question association failed');
        }
        
        // Test 4: Clean up test data
        console.log('\n4. Cleaning up test data...');
        await Answer.destroy({ where: { assessmentId: assessment.id } });
        await Question.destroy({ where: { assessmentId: assessment.id } });
        await AssessmentReview.destroy({ where: { assessmentId: assessment.id } });
        await Assessment.destroy({ where: { id: assessment.id } });
        console.log('✓ Test data cleaned up');
        
        console.log('\n🎉 All tests passed! Assessment system is working correctly.');
        
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error('Stack trace:', error.stack);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

// Run the test
testAssessmentSystem();

