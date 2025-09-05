const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const User = require('./models/User');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function analyzeAssessments() {
    try {
        console.log('🔍 ANALYZING ASSESSMENTS DATABASE...\n');
        console.log('=' .repeat(80));

        // 1. BASIC STATISTICS
        console.log('📊 BASIC STATISTICS');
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

        console.log('\n📋 Assessments by Status:');
        assessmentsByStatus.forEach(item => {
            console.log(`  ${item.status || 'NULL'}: ${item.count}`);
        });

        // 2. ASSESSMENT DETAILS
        console.log('\n📝 ASSESSMENT DETAILS');
        console.log('-' .repeat(40));

        const allAssessments = await Assessment.findAll({
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: Question,
                as: 'questions',
                attributes: ['id']
            }, {
                model: Answer,
                as: 'answers',
                attributes: ['id']
            }],
            order: [['createdAt', 'DESC']]
        });

        console.log('\n📋 All Assessments:');
        allAssessments.forEach((assessment, index) => {
            console.log(`\n${index + 1}. Assessment ID: ${assessment.id}`);
            console.log(`   Title: "${assessment.title || 'No title'}"`);
            console.log(`   Status: ${assessment.status || 'NULL'}`);
            console.log(`   Risk Level: ${assessment.riskLevel || 'NULL'}`);
            console.log(`   Student: ${assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : 'No student'}`);
            console.log(`   Psychologist: ${assessment.psychologist ? `${assessment.psychologist.firstName} ${assessment.psychologist.lastName}` : 'No psychologist'}`);
            console.log(`   Questions: ${assessment.questions ? assessment.questions.length : 0}`);
            console.log(`   Answers: ${assessment.answers ? assessment.answers.length : 0}`);
            console.log(`   Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            console.log(`   Completed: ${assessment.completedAt ? new Date(assessment.completedAt).toLocaleDateString() : 'Not completed'}`);
            console.log(`   Due Date: ${assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date'}`);
        });

        // 3. PROBLEMATIC ASSESSMENTS
        console.log('\n⚠️  PROBLEMATIC ASSESSMENTS');
        console.log('-' .repeat(40));

        // Assessments with no title
        const noTitleAssessments = allAssessments.filter(a => !a.title || a.title.trim() === '');
        if (noTitleAssessments.length > 0) {
            console.log(`\n🚨 Assessments with no title (${noTitleAssessments.length}):`);
            noTitleAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Status: ${assessment.status}, Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            });
        }

        // Assessments with no student
        const noStudentAssessments = allAssessments.filter(a => !a.student);
        if (noStudentAssessments.length > 0) {
            console.log(`\n🚨 Assessments with no student (${noStudentAssessments.length}):`);
            noStudentAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Status: ${assessment.status}`);
            });
        }

        // Assessments with no psychologist
        const noPsychologistAssessments = allAssessments.filter(a => !a.psychologist);
        if (noPsychologistAssessments.length > 0) {
            console.log(`\n🚨 Assessments with no psychologist (${noPsychologistAssessments.length}):`);
            noPsychologistAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Student: ${assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : 'No student'}`);
            });
        }

        // Assessments with no questions
        const noQuestionsAssessments = allAssessments.filter(a => !a.questions || a.questions.length === 0);
        if (noQuestionsAssessments.length > 0) {
            console.log(`\n🚨 Assessments with no questions (${noQuestionsAssessments.length}):`);
            noQuestionsAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Status: ${assessment.status}`);
            });
        }

        // Completed assessments with no answers
        const completedNoAnswers = allAssessments.filter(a => a.status === 'completed' && (!a.answers || a.answers.length === 0));
        if (completedNoAnswers.length > 0) {
            console.log(`\n🚨 Completed assessments with no answers (${completedNoAnswers.length}):`);
            completedNoAnswers.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Student: ${assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : 'No student'}`);
            });
        }

        // 4. DUPLICATE ASSESSMENTS
        console.log('\n🔄 DUPLICATE ASSESSMENTS');
        console.log('-' .repeat(40));

        const titleGroups = {};
        allAssessments.forEach(assessment => {
            const title = assessment.title || 'No title';
            if (!titleGroups[title]) {
                titleGroups[title] = [];
            }
            titleGroups[title].push(assessment);
        });

        const duplicates = Object.entries(titleGroups).filter(([title, assessments]) => assessments.length > 1);
        if (duplicates.length > 0) {
            console.log(`\n🔄 Duplicate assessment titles (${duplicates.length} groups):`);
            duplicates.forEach(([title, assessments]) => {
                console.log(`\n   Title: "${title}" (${assessments.length} assessments):`);
                assessments.forEach(assessment => {
                    console.log(`     ID: ${assessment.id}, Status: ${assessment.status}, Student: ${assessment.student ? `${assessment.student.firstName} ${assessment.student.lastName}` : 'No student'}, Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
                });
            });
        }

        // 5. OLD/INACTIVE ASSESSMENTS
        console.log('\n📅 OLD/INACTIVE ASSESSMENTS');
        console.log('-' .repeat(40));

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const oldAssessments = allAssessments.filter(a => {
            const createdAt = new Date(a.createdAt);
            return createdAt < thirtyDaysAgo && a.status !== 'completed';
        });

        if (oldAssessments.length > 0) {
            console.log(`\n📅 Assessments older than 30 days and not completed (${oldAssessments.length}):`);
            oldAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Status: ${assessment.status}, Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            });
        }

        // 6. ASSESSMENT REVIEWS
        console.log('\n📋 ASSESSMENT REVIEWS');
        console.log('-' .repeat(40));

        const reviewsCount = await AssessmentReview.count();
        console.log(`Total Reviews: ${reviewsCount}`);

        const assessmentsWithReviews = await Assessment.findAll({
            include: [{
                model: AssessmentReview,
                as: 'review',
                attributes: ['id', 'overallRiskLevel', 'isUrgent', 'reviewedAt']
            }],
            where: {
                '$review.id$': { [sequelize.Op.ne]: null }
            }
        });

        console.log(`\nAssessments with reviews: ${assessmentsWithReviews.length}`);
        assessmentsWithReviews.forEach(assessment => {
            console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Risk: ${assessment.review.overallRiskLevel}, Urgent: ${assessment.review.isUrgent}`);
        });

        // 7. RECOMMENDATIONS
        console.log('\n💡 CLEANUP RECOMMENDATIONS');
        console.log('-' .repeat(40));

        let recommendations = [];

        if (noTitleAssessments.length > 0) {
            recommendations.push(`🗑️  Delete ${noTitleAssessments.length} assessments with no title`);
        }

        if (noStudentAssessments.length > 0) {
            recommendations.push(`🗑️  Delete ${noStudentAssessments.length} assessments with no student`);
        }

        if (noQuestionsAssessments.length > 0) {
            recommendations.push(`🗑️  Delete ${noQuestionsAssessments.length} assessments with no questions`);
        }

        if (completedNoAnswers.length > 0) {
            recommendations.push(`🔧 Fix ${completedNoAnswers.length} completed assessments with no answers`);
        }

        if (oldAssessments.length > 0) {
            recommendations.push(`🗑️  Consider deleting ${oldAssessments.length} old incomplete assessments`);
        }

        if (duplicates.length > 0) {
            recommendations.push(`🔄 Review ${duplicates.length} groups of duplicate assessments`);
        }

        if (recommendations.length === 0) {
            console.log('✅ No cleanup recommendations - your database looks clean!');
        } else {
            recommendations.forEach((rec, index) => {
                console.log(`${index + 1}. ${rec}`);
            });
        }

        // 8. SUMMARY
        console.log('\n📊 SUMMARY');
        console.log('=' .repeat(80));
        console.log(`Total Assessments: ${totalAssessments}`);
        console.log(`Assessments with issues: ${noTitleAssessments.length + noStudentAssessments.length + noQuestionsAssessments.length + completedNoAnswers.length}`);
        console.log(`Duplicate groups: ${duplicates.length}`);
        console.log(`Old incomplete assessments: ${oldAssessments.length}`);
        console.log(`Assessments with reviews: ${assessmentsWithReviews.length}`);

        console.log('\n✅ Analysis complete!');

    } catch (error) {
        console.error('❌ Error analyzing assessments:', error);
    } finally {
        await sequelize.close();
    }
}

analyzeAssessments();
