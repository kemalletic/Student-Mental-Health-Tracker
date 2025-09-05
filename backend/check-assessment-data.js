const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const Answer = require('./models/Answer');
const Question = require('./models/Question');
const User = require('./models/User');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function checkAssessmentData() {
    try {
        console.log('🔍 Checking assessment data in database...\n');
        
        // Check total assessments
        const totalAssessments = await Assessment.count();
        console.log(`📊 Total assessments: ${totalAssessments}`);
        
        // Check completed assessments
        const completedAssessments = await Assessment.count({
            where: { status: 'completed' }
        });
        console.log(`✅ Completed assessments: ${completedAssessments}`);
        
        // Check students
        const students = await User.count({
            where: { role: 'student' }
        });
        console.log(`👨‍🎓 Total students: ${students}`);
        
        // Get sample completed assessments with details
        const sampleAssessments = await Assessment.findAll({
            where: { status: 'completed' },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }, {
                model: Answer,
                as: 'answers',
                include: [{
                    model: Question,
                    as: 'question',
                    attributes: ['id', 'type', 'questionText']
                }]
            }],
            limit: 3
        });
        
        console.log(`\n📋 Sample completed assessments:`);
        sampleAssessments.forEach((assessment, index) => {
            console.log(`\n${index + 1}. Assessment: "${assessment.title}"`);
            console.log(`   Student: ${assessment.student?.firstName} ${assessment.student?.lastName} (ID: ${assessment.studentId})`);
            console.log(`   Completed: ${assessment.completedAt}`);
            console.log(`   Answers: ${assessment.answers?.length || 0}`);
            
            if (assessment.answers && assessment.answers.length > 0) {
                assessment.answers.forEach((answer, answerIndex) => {
                    console.log(`     Answer ${answerIndex + 1}: ${answer.answerValue} (Type: ${answer.question?.type})`);
                });
            }
        });
        
        // Check if we have any students with completed assessments
        const studentsWithCompletedAssessments = await Assessment.findAll({
            where: { status: 'completed' },
            attributes: ['studentId'],
            group: ['studentId']
        });
        
        console.log(`\n👥 Students with completed assessments: ${studentsWithCompletedAssessments.length}`);
        studentsWithCompletedAssessments.forEach(assessment => {
            console.log(`   Student ID: ${assessment.studentId}`);
        });
        
    } catch (error) {
        console.error('❌ Error checking assessment data:', error);
    } finally {
        await sequelize.close();
    }
}

checkAssessmentData();
