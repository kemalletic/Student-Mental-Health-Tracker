const sequelize = require('./config/database');
const Answer = require('./models/Answer');
const Question = require('./models/Question');
const Assessment = require('./models/Assessment');
const User = require('./models/User');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function checkAnswers() {
    try {
        console.log('🔍 Checking answers in database...\n');
        
        // Check total answers
        const totalAnswers = await Answer.count();
        console.log(`📊 Total answers: ${totalAnswers}`);
        
        // Check answers by assessment
        const answersByAssessment = await Answer.findAll({
            include: [{
                model: Assessment,
                as: 'assessment',
                attributes: ['id', 'title', 'status']
            }, {
                model: Question,
                as: 'question',
                attributes: ['id', 'questionText', 'type']
            }],
            limit: 10
        });
        
        console.log(`\n📋 Sample answers:`);
        answersByAssessment.forEach((answer, index) => {
            console.log(`\n${index + 1}. Answer ID: ${answer.id}`);
            console.log(`   Assessment: "${answer.assessment?.title}" (ID: ${answer.assessmentId})`);
            console.log(`   Question: "${answer.question?.questionText}" (Type: ${answer.question?.type})`);
            console.log(`   Answer Value: ${answer.answerValue}`);
            console.log(`   Student ID: ${answer.studentId}`);
        });
        
        // Check answers for completed assessments
        const completedAssessments = await Assessment.findAll({
            where: { status: 'completed' },
            include: [{
                model: Answer,
                as: 'answers',
                required: false
            }],
            limit: 5
        });
        
        console.log(`\n📋 Completed assessments with answer counts:`);
        completedAssessments.forEach((assessment, index) => {
            console.log(`\n${index + 1}. Assessment: "${assessment.title}" (ID: ${assessment.id})`);
            console.log(`   Status: ${assessment.status}`);
            console.log(`   Answers: ${assessment.answers?.length || 0}`);
            if (assessment.answers && assessment.answers.length > 0) {
                assessment.answers.forEach((answer, answerIndex) => {
                    console.log(`     Answer ${answerIndex + 1}: ${answer.answerValue}`);
                });
            }
        });
        
    } catch (error) {
        console.error('❌ Error checking answers:', error);
    } finally {
        await sequelize.close();
    }
}

checkAnswers();
