const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const User = require('./models/User');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function analyzeAssessmentTables() {
    try {
        console.log('🔍 ANALYZING ASSESSMENT-RELATED TABLES...\n');
        console.log('=' .repeat(80));

        // 1. ASSESSMENTS TABLE
        console.log('📋 ASSESSMENTS TABLE');
        console.log('-' .repeat(40));
        
        const totalAssessments = await Assessment.count();
        console.log(`Total Assessments: ${totalAssessments}`);

        const assessmentsByStatus = await Assessment.findAll({
            attributes: [
                'status',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['status'],
            raw: true
        });

        console.log('\nAssessments by Status:');
        assessmentsByStatus.forEach(item => {
            console.log(`  ${item.status || 'NULL'}: ${item.count}`);
        });

        // Show sample assessments
        const sampleAssessments = await Assessment.findAll({
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName']
            }],
            limit: 5,
            order: [['createdAt', 'DESC']]
        });

        console.log('\nSample Assessments:');
        sampleAssessments.forEach((assessment, index) => {
            console.log(`\n${index + 1}. ID: ${assessment.id}`);
            console.log(`   Title: "${assessment.title || 'No title'}"`);
            console.log(`   Status: ${assessment.status || 'NULL'}`);
            console.log(`   Risk Level: ${assessment.riskLevel || 'NULL'}`);
            console.log(`   Student: ${assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : 'No student'}`);
            console.log(`   Psychologist: ${assessment.psychologist ? `${assessment.psychologist.firstName} ${assessment.psychologist.lastName}` : 'No psychologist'}`);
            console.log(`   Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            console.log(`   Completed: ${assessment.completedAt ? new Date(assessment.completedAt).toLocaleDateString() : 'Not completed'}`);
        });

        // 2. QUESTIONS TABLE
        console.log('\n\n❓ QUESTIONS TABLE');
        console.log('-' .repeat(40));
        
        const totalQuestions = await Question.count();
        console.log(`Total Questions: ${totalQuestions}`);

        const questionsByType = await Question.findAll({
            attributes: [
                'type',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['type'],
            raw: true
        });

        console.log('\nQuestions by Type:');
        questionsByType.forEach(item => {
            console.log(`  ${item.type || 'NULL'}: ${item.count}`);
        });

        // Show sample questions
        const sampleQuestions = await Question.findAll({
            include: [{
                model: Assessment,
                as: 'assessment',
                attributes: ['id', 'title']
            }],
            limit: 5,
            order: [['createdAt', 'DESC']]
        });

        console.log('\nSample Questions:');
        sampleQuestions.forEach((question, index) => {
            console.log(`\n${index + 1}. ID: ${question.id}`);
            console.log(`   Text: "${question.questionText || 'No text'}"`);
            console.log(`   Type: ${question.type || 'NULL'}`);
            console.log(`   Assessment: ${question.assessment ? question.assessment.title : 'No assessment'}`);
            console.log(`   Scale: ${question.scaleMin || 'N/A'} - ${question.scaleMax || 'N/A'}`);
            console.log(`   Risk Weight: ${question.riskWeight || 'N/A'}`);
        });

        // 3. ANSWERS TABLE
        console.log('\n\n💬 ANSWERS TABLE');
        console.log('-' .repeat(40));
        
        const totalAnswers = await Answer.count();
        console.log(`Total Answers: ${totalAnswers}`);

        // Show sample answers
        const sampleAnswers = await Answer.findAll({
            include: [{
                model: Question,
                as: 'question',
                attributes: ['id', 'questionText', 'type']
            }, {
                model: Assessment,
                as: 'assessment',
                attributes: ['id', 'title']
            }, {
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName']
            }],
            limit: 5,
            order: [['answeredAt', 'DESC']]
        });

        console.log('\nSample Answers:');
        sampleAnswers.forEach((answer, index) => {
            console.log(`\n${index + 1}. ID: ${answer.id}`);
            console.log(`   Answer Value: "${answer.answerValue || 'No value'}"`);
            console.log(`   Scale Value: ${answer.scaleValue || 'N/A'}`);
            console.log(`   Question: "${answer.question ? answer.question.questionText : 'No question'}"`);
            console.log(`   Question Type: ${answer.question ? answer.question.type : 'N/A'}`);
            console.log(`   Assessment: ${answer.assessment ? answer.assessment.title : 'No assessment'}`);
            console.log(`   Student: ${answer.student ? `${answer.student.firstName} ${answer.student.lastName}` : 'No student'}`);
            console.log(`   Answered: ${answer.answeredAt ? new Date(answer.answeredAt).toLocaleDateString() : 'N/A'}`);
        });

        // 4. ASSESSMENT REVIEWS TABLE
        console.log('\n\n📝 ASSESSMENT REVIEWS TABLE');
        console.log('-' .repeat(40));
        
        const totalReviews = await AssessmentReview.count();
        console.log(`Total Reviews: ${totalReviews}`);

        const reviewsByRiskLevel = await AssessmentReview.findAll({
            attributes: [
                'overallRiskLevel',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['overallRiskLevel'],
            raw: true
        });

        console.log('\nReviews by Risk Level:');
        reviewsByRiskLevel.forEach(item => {
            console.log(`  ${item.overallRiskLevel || 'NULL'}: ${item.count}`);
        });

        const reviewsByAction = await AssessmentReview.findAll({
            attributes: [
                'actionRequired',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['actionRequired'],
            raw: true
        });

        console.log('\nReviews by Action Required:');
        reviewsByAction.forEach(item => {
            console.log(`  ${item.actionRequired || 'NULL'}: ${item.count}`);
        });

        // Show sample reviews
        const sampleReviews = await AssessmentReview.findAll({
            include: [{
                model: Assessment,
                as: 'assessment',
                attributes: ['id', 'title']
            }],
            limit: 5,
            order: [['reviewedAt', 'DESC']]
        });

        console.log('\nSample Reviews:');
        sampleReviews.forEach((review, index) => {
            console.log(`\n${index + 1}. ID: ${review.id}`);
            console.log(`   Assessment: ${review.assessment ? review.assessment.title : 'No assessment'}`);
            console.log(`   Risk Level: ${review.overallRiskLevel || 'NULL'}`);
            console.log(`   Risk Score: ${review.riskScore || 'N/A'}`);
            console.log(`   Action Required: ${review.actionRequired || 'NULL'}`);
            console.log(`   Is Urgent: ${review.isUrgent ? 'Yes' : 'No'}`);
            console.log(`   Action Completed: ${review.actionCompleted ? 'Yes' : 'No'}`);
            console.log(`   Clinical Notes: ${review.clinicalNotes ? 'Yes' : 'No'}`);
            console.log(`   Reviewed: ${review.reviewedAt ? new Date(review.reviewedAt).toLocaleDateString() : 'N/A'}`);
        });

        // 5. TABLE RELATIONSHIPS ANALYSIS
        console.log('\n\n🔗 TABLE RELATIONSHIPS ANALYSIS');
        console.log('-' .repeat(40));

        // Assessments with questions
        const assessmentsWithQuestions = await Assessment.findAll({
            include: [{
                model: Question,
                as: 'questions',
                attributes: ['id']
            }],
            where: {
                '$questions.id$': { [sequelize.Sequelize.Op.ne]: null }
            }
        });

        console.log(`Assessments with questions: ${assessmentsWithQuestions.length}`);

        // Assessments with answers
        const assessmentsWithAnswers = await Assessment.findAll({
            include: [{
                model: Answer,
                as: 'answers',
                attributes: ['id']
            }],
            where: {
                '$answers.id$': { [sequelize.Sequelize.Op.ne]: null }
            }
        });

        console.log(`Assessments with answers: ${assessmentsWithAnswers.length}`);

        // Assessments with reviews
        const assessmentsWithReviews = await Assessment.findAll({
            include: [{
                model: AssessmentReview,
                as: 'review',
                attributes: ['id']
            }],
            where: {
                '$review.id$': { [sequelize.Sequelize.Op.ne]: null }
            }
        });

        console.log(`Assessments with reviews: ${assessmentsWithReviews.length}`);

        // 6. DATA INTEGRITY ISSUES
        console.log('\n\n⚠️  DATA INTEGRITY ISSUES');
        console.log('-' .repeat(40));

        // Orphaned questions (questions without assessments)
        const orphanedQuestions = await Question.findAll({
            include: [{
                model: Assessment,
                as: 'assessment',
                required: false
            }],
            where: {
                '$assessment.id$': null
            }
        });

        if (orphanedQuestions.length > 0) {
            console.log(`\n🚨 Orphaned questions (${orphanedQuestions.length}):`);
            orphanedQuestions.forEach(question => {
                console.log(`   ID: ${question.id}, Text: "${question.questionText || 'No text'}"`);
            });
        }

        // Orphaned answers (answers without questions or assessments)
        const orphanedAnswers = await Answer.findAll({
            include: [{
                model: Question,
                as: 'question',
                required: false
            }, {
                model: Assessment,
                as: 'assessment',
                required: false
            }],
            where: {
                [sequelize.Sequelize.Op.or]: [
                    { '$question.id$': null },
                    { '$assessment.id$': null }
                ]
            }
        });

        if (orphanedAnswers.length > 0) {
            console.log(`\n🚨 Orphaned answers (${orphanedAnswers.length}):`);
            orphanedAnswers.forEach(answer => {
                console.log(`   ID: ${answer.id}, Value: "${answer.answerValue || 'No value'}"`);
            });
        }

        // Orphaned reviews (reviews without assessments)
        const orphanedReviews = await AssessmentReview.findAll({
            include: [{
                model: Assessment,
                as: 'assessment',
                required: false
            }],
            where: {
                '$assessment.id$': null
            }
        });

        if (orphanedReviews.length > 0) {
            console.log(`\n🚨 Orphaned reviews (${orphanedReviews.length}):`);
            orphanedReviews.forEach(review => {
                console.log(`   ID: ${review.id}, Risk Level: ${review.overallRiskLevel}`);
            });
        }

        // 7. CLEANUP RECOMMENDATIONS
        console.log('\n\n💡 CLEANUP RECOMMENDATIONS');
        console.log('-' .repeat(40));

        let recommendations = [];

        if (orphanedQuestions.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedQuestions.length} orphaned questions`);
        }

        if (orphanedAnswers.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedAnswers.length} orphaned answers`);
        }

        if (orphanedReviews.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedReviews.length} orphaned reviews`);
        }

        // Check for assessments with no questions
        const assessmentsNoQuestions = await Assessment.findAll({
            include: [{
                model: Question,
                as: 'questions',
                required: false
            }],
            where: {
                '$questions.id$': null
            }
        });

        if (assessmentsNoQuestions.length > 0) {
            recommendations.push(`🗑️  Delete ${assessmentsNoQuestions.length} assessments with no questions`);
        }

        // Check for completed assessments with no answers
        const completedNoAnswers = await Assessment.findAll({
            include: [{
                model: Answer,
                as: 'answers',
                required: false
            }],
            where: {
                status: 'completed',
                '$answers.id$': null
            }
        });

        if (completedNoAnswers.length > 0) {
            recommendations.push(`🔧 Fix ${completedNoAnswers.length} completed assessments with no answers`);
        }

        if (recommendations.length === 0) {
            console.log('✅ No cleanup recommendations - your assessment tables look clean!');
        } else {
            recommendations.forEach((rec, index) => {
                console.log(`${index + 1}. ${rec}`);
            });
        }

        // 8. SUMMARY
        console.log('\n\n📊 SUMMARY');
        console.log('=' .repeat(80));
        console.log(`Total Assessments: ${totalAssessments}`);
        console.log(`Total Questions: ${totalQuestions}`);
        console.log(`Total Answers: ${totalAnswers}`);
        console.log(`Total Reviews: ${totalReviews}`);
        console.log(`Assessments with questions: ${assessmentsWithQuestions.length}`);
        console.log(`Assessments with answers: ${assessmentsWithAnswers.length}`);
        console.log(`Assessments with reviews: ${assessmentsWithReviews.length}`);
        console.log(`Orphaned records: ${orphanedQuestions.length + orphanedAnswers.length + orphanedReviews.length}`);

        console.log('\n✅ Assessment tables analysis complete!');

    } catch (error) {
        console.error('❌ Error analyzing assessment tables:', error);
    } finally {
        await sequelize.close();
    }
}

analyzeAssessmentTables();
