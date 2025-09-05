const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const User = require('./models/User');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function analyzeUnusedAssessmentTables() {
    try {
        console.log('🔍 ANALYZING UNUSED ASSESSMENT TABLES...\n');
        console.log('=' .repeat(80));

        // 1. CHECK WHICH TABLES EXIST
        console.log('📋 ASSESSMENT-RELATED TABLES IN DATABASE');
        console.log('-' .repeat(40));

        const tables = [
            { name: 'assessments', model: Assessment },
            { name: 'questions', model: Question },
            { name: 'answers', model: Answer },
            { name: 'assessment_reviews', model: AssessmentReview }
        ];

        for (const table of tables) {
            try {
                const count = await table.model.count();
                console.log(`✅ ${table.name}: ${count} records`);
            } catch (error) {
                console.log(`❌ ${table.name}: Table does not exist or error`);
            }
        }

        // 2. ANALYZE TABLE USAGE
        console.log('\n\n📊 TABLE USAGE ANALYSIS');
        console.log('-' .repeat(40));

        // Check Assessments table usage
        console.log('\n📋 ASSESSMENTS TABLE USAGE:');
        const totalAssessments = await Assessment.count();
        console.log(`Total assessments: ${totalAssessments}`);

        const assessmentsWithQuestions = await Assessment.count({
            include: [{
                model: Question,
                as: 'questions',
                required: true
            }]
        });
        console.log(`Assessments with questions: ${assessmentsWithQuestions}`);

        const assessmentsWithAnswers = await Assessment.count({
            include: [{
                model: Answer,
                as: 'answers',
                required: true
            }]
        });
        console.log(`Assessments with answers: ${assessmentsWithAnswers}`);

        const assessmentsWithReviews = await Assessment.count({
            include: [{
                model: AssessmentReview,
                as: 'review',
                required: true
            }]
        });
        console.log(`Assessments with reviews: ${assessmentsWithReviews}`);

        // Check Questions table usage
        console.log('\n❓ QUESTIONS TABLE USAGE:');
        const totalQuestions = await Question.count();
        console.log(`Total questions: ${totalQuestions}`);

        const questionsWithAnswers = await Question.count({
            include: [{
                model: Answer,
                as: 'answers',
                required: true
            }]
        });
        console.log(`Questions with answers: ${questionsWithAnswers}`);

        // Check Answers table usage
        console.log('\n💬 ANSWERS TABLE USAGE:');
        const totalAnswers = await Answer.count();
        console.log(`Total answers: ${totalAnswers}`);

        // Check AssessmentReviews table usage
        console.log('\n📝 ASSESSMENT_REVIEWS TABLE USAGE:');
        const totalReviews = await AssessmentReview.count();
        console.log(`Total reviews: ${totalReviews}`);

        // 3. IDENTIFY UNUSED RECORDS
        console.log('\n\n⚠️  UNUSED RECORDS ANALYSIS');
        console.log('-' .repeat(40));

        // Assessments without questions (unused)
        const unusedAssessments = await Assessment.findAll({
            include: [{
                model: Question,
                as: 'questions',
                required: false
            }],
            where: {
                '$questions.id$': null
            },
            attributes: ['id', 'title', 'status', 'createdAt']
        });

        console.log(`\n🗑️  Assessments without questions (${unusedAssessments.length}):`);
        if (unusedAssessments.length > 0) {
            unusedAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Status: ${assessment.status}, Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            });
        }

        // Questions without answers (unused)
        const unusedQuestions = await Question.findAll({
            include: [{
                model: Answer,
                as: 'answers',
                required: false
            }],
            where: {
                '$answers.id$': null
            },
            attributes: ['id', 'questionText', 'type', 'createdAt']
        });

        console.log(`\n🗑️  Questions without answers (${unusedQuestions.length}):`);
        if (unusedQuestions.length > 0) {
            unusedQuestions.forEach(question => {
                console.log(`   ID: ${question.id}, Text: "${question.questionText || 'No text'}", Type: ${question.type}, Created: ${question.createdAt ? new Date(question.createdAt).toLocaleDateString() : 'NULL'}`);
            });
        }

        // Completed assessments without answers (incorrect status)
        const incorrectStatusAssessments = await Assessment.findAll({
            include: [{
                model: Answer,
                as: 'answers',
                required: false
            }],
            where: {
                status: 'completed',
                '$answers.id$': null
            },
            attributes: ['id', 'title', 'createdAt', 'completedAt']
        });

        console.log(`\n🔧 Completed assessments without answers (${incorrectStatusAssessments.length}):`);
        if (incorrectStatusAssessments.length > 0) {
            incorrectStatusAssessments.forEach(assessment => {
                console.log(`   ID: ${assessment.id}, Title: "${assessment.title || 'No title'}", Created: ${assessment.createdAt ? new Date(assessment.createdAt).toLocaleDateString() : 'NULL'}`);
            });
        }

        // 4. CHECK FOR ORPHANED RECORDS
        console.log('\n\n🔗 ORPHANED RECORDS');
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
            },
            attributes: ['id', 'questionText', 'type']
        });

        console.log(`\n🚨 Orphaned questions (${orphanedQuestions.length}):`);
        if (orphanedQuestions.length > 0) {
            orphanedQuestions.forEach(question => {
                console.log(`   ID: ${question.id}, Text: "${question.questionText || 'No text'}", Type: ${question.type}`);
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
            },
            attributes: ['id', 'answerValue', 'scaleValue']
        });

        console.log(`\n🚨 Orphaned answers (${orphanedAnswers.length}):`);
        if (orphanedAnswers.length > 0) {
            orphanedAnswers.forEach(answer => {
                console.log(`   ID: ${answer.id}, Value: "${answer.answerValue || 'No value'}", Scale: ${answer.scaleValue || 'N/A'}`);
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
            },
            attributes: ['id', 'overallRiskLevel', 'reviewedAt']
        });

        console.log(`\n🚨 Orphaned reviews (${orphanedReviews.length}):`);
        if (orphanedReviews.length > 0) {
            orphanedReviews.forEach(review => {
                console.log(`   ID: ${review.id}, Risk Level: ${review.overallRiskLevel}, Reviewed: ${review.reviewedAt ? new Date(review.reviewedAt).toLocaleDateString() : 'N/A'}`);
            });
        }

        // 5. RECOMMENDATIONS FOR CLEANUP
        console.log('\n\n💡 CLEANUP RECOMMENDATIONS');
        console.log('-' .repeat(40));

        let recommendations = [];
        let totalToDelete = 0;

        if (unusedAssessments.length > 0) {
            recommendations.push(`🗑️  Delete ${unusedAssessments.length} assessments without questions`);
            totalToDelete += unusedAssessments.length;
        }

        if (unusedQuestions.length > 0) {
            recommendations.push(`🗑️  Delete ${unusedQuestions.length} questions without answers`);
            totalToDelete += unusedQuestions.length;
        }

        if (incorrectStatusAssessments.length > 0) {
            recommendations.push(`🔧 Fix status of ${incorrectStatusAssessments.length} completed assessments without answers`);
        }

        if (orphanedQuestions.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedQuestions.length} orphaned questions`);
            totalToDelete += orphanedQuestions.length;
        }

        if (orphanedAnswers.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedAnswers.length} orphaned answers`);
            totalToDelete += orphanedAnswers.length;
        }

        if (orphanedReviews.length > 0) {
            recommendations.push(`🗑️  Delete ${orphanedReviews.length} orphaned reviews`);
            totalToDelete += orphanedReviews.length;
        }

        if (recommendations.length === 0) {
            console.log('✅ No cleanup needed - all tables are properly used!');
        } else {
            recommendations.forEach((rec, index) => {
                console.log(`${index + 1}. ${rec}`);
            });
            console.log(`\n📊 Total records to delete: ${totalToDelete}`);
        }

        // 6. SUMMARY
        console.log('\n\n📊 SUMMARY');
        console.log('=' .repeat(80));
        console.log(`Total Assessments: ${totalAssessments}`);
        console.log(`Total Questions: ${totalQuestions}`);
        console.log(`Total Answers: ${totalAnswers}`);
        console.log(`Total Reviews: ${totalReviews}`);
        console.log(`Unused Assessments: ${unusedAssessments.length}`);
        console.log(`Unused Questions: ${unusedQuestions.length}`);
        console.log(`Orphaned Records: ${orphanedQuestions.length + orphanedAnswers.length + orphanedReviews.length}`);
        console.log(`Records to Delete: ${totalToDelete}`);

        // 7. CHECK IF TABLES CAN BE COMPLETELY REMOVED
        console.log('\n\n🔍 CAN TABLES BE COMPLETELY REMOVED?');
        console.log('-' .repeat(40));

        if (totalAssessments === 0) {
            console.log('❌ assessments table: CANNOT REMOVE - Core table for the application');
        } else if (unusedAssessments.length === totalAssessments) {
            console.log('✅ assessments table: CAN BE REMOVED - All records are unused');
        } else {
            console.log('⚠️  assessments table: KEEP - Has useful records');
        }

        if (totalQuestions === 0) {
            console.log('❌ questions table: CANNOT REMOVE - Core table for assessments');
        } else if (unusedQuestions.length === totalQuestions) {
            console.log('✅ questions table: CAN BE REMOVED - All records are unused');
        } else {
            console.log('⚠️  questions table: KEEP - Has useful records');
        }

        if (totalAnswers === 0) {
            console.log('❌ answers table: CANNOT REMOVE - Core table for student responses');
        } else if (orphanedAnswers.length === totalAnswers) {
            console.log('✅ answers table: CAN BE REMOVED - All records are orphaned');
        } else {
            console.log('⚠️  answers table: KEEP - Has useful records');
        }

        if (totalReviews === 0) {
            console.log('❌ assessment_reviews table: CANNOT REMOVE - Core table for psychologist reviews');
        } else if (orphanedReviews.length === totalReviews) {
            console.log('✅ assessment_reviews table: CAN BE REMOVED - All records are orphaned');
        } else {
            console.log('⚠️  assessment_reviews table: KEEP - Has useful records');
        }

        console.log('\n✅ Analysis complete!');

    } catch (error) {
        console.error('❌ Error analyzing unused assessment tables:', error);
    } finally {
        await sequelize.close();
    }
}

analyzeUnusedAssessmentTables();
