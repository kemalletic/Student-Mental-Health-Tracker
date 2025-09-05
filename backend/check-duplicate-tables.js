const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const User = require('./models/User');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');
const Appointment = require('./models/Appointment');
const Chat = require('./models/Chat');
const Notification = require('./models/Notification');
const CallRequest = require('./models/CallRequest');
const PsychologistPatient = require('./models/PsychologistPatient');
const ActivityLog = require('./models/ActivityLog');
const ReviewRating = require('./models/ReviewRating');

// Setup associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function checkDuplicateTables() {
    try {
        console.log('🔍 CHECKING FOR DUPLICATE/REDUNDANT TABLES...\n');
        console.log('=' .repeat(80));

        // 1. LIST ALL TABLES
        console.log('📋 ALL TABLES IN DATABASE');
        console.log('-' .repeat(40));

        const allTables = [
            { name: 'users', model: User, purpose: 'User accounts (students/psychologists)' },
            { name: 'assessments', model: Assessment, purpose: 'Mental health assessments' },
            { name: 'questions', model: Question, purpose: 'Assessment questions' },
            { name: 'answers', model: Answer, purpose: 'Student answers to questions' },
            { name: 'assessment_reviews', model: AssessmentReview, purpose: 'Psychologist reviews of assessments' },
            { name: 'appointments', model: Appointment, purpose: 'Scheduled appointments' },
            { name: 'chats', model: Chat, purpose: 'Chat messages between users' },
            { name: 'notifications', model: Notification, purpose: 'System notifications' },
            { name: 'call_requests', model: CallRequest, purpose: 'Video call requests' },
            { name: 'psychologist_patients', model: PsychologistPatient, purpose: 'Psychologist-student relationships' },
            { name: 'activity_logs', model: ActivityLog, purpose: 'User activity tracking' },
            { name: 'review_ratings', model: ReviewRating, purpose: 'Ratings and reviews' }
        ];

        for (const table of allTables) {
            try {
                const count = await table.model.count();
                console.log(`✅ ${table.name}: ${count} records - ${table.purpose}`);
            } catch (error) {
                console.log(`❌ ${table.name}: Table does not exist or error`);
            }
        }

        // 2. CHECK FOR POTENTIAL DUPLICATES
        console.log('\n\n🔍 POTENTIAL DUPLICATE ANALYSIS');
        console.log('-' .repeat(40));

        // Check if there are multiple assessment-related tables
        console.log('\n📋 ASSESSMENT-RELATED TABLES:');
        const assessmentTables = allTables.filter(t => 
            t.name.includes('assessment') || 
            t.name.includes('question') || 
            t.name.includes('answer') ||
            t.name.includes('review')
        );
        
        assessmentTables.forEach(table => {
            console.log(`   - ${table.name}: ${table.purpose}`);
        });

        if (assessmentTables.length > 1) {
            console.log(`\n⚠️  Found ${assessmentTables.length} assessment-related tables`);
        }

        // Check if there are multiple user relationship tables
        console.log('\n👥 USER RELATIONSHIP TABLES:');
        const relationshipTables = allTables.filter(t => 
            t.name.includes('patient') || 
            t.name.includes('psychologist') ||
            t.name.includes('user')
        );
        
        relationshipTables.forEach(table => {
            console.log(`   - ${table.name}: ${table.purpose}`);
        });

        if (relationshipTables.length > 1) {
            console.log(`\n⚠️  Found ${relationshipTables.length} user relationship tables`);
        }

        // Check if there are multiple communication tables
        console.log('\n💬 COMMUNICATION TABLES:');
        const communicationTables = allTables.filter(t => 
            t.name.includes('chat') || 
            t.name.includes('call') ||
            t.name.includes('notification') ||
            t.name.includes('appointment')
        );
        
        communicationTables.forEach(table => {
            console.log(`   - ${table.name}: ${table.purpose}`);
        });

        if (communicationTables.length > 1) {
            console.log(`\n⚠️  Found ${communicationTables.length} communication tables`);
        }

        // 3. CHECK FOR REDUNDANT DATA
        console.log('\n\n📊 REDUNDANT DATA ANALYSIS');
        console.log('-' .repeat(40));

        // Check if assessment_reviews and review_ratings serve similar purposes
        const reviewsCount = await AssessmentReview.count();
        const ratingsCount = await ReviewRating.count();
        
        console.log(`\n📝 Assessment Reviews: ${reviewsCount} records`);
        console.log(`⭐ Review Ratings: ${ratingsCount} records`);
        
        if (reviewsCount > 0 && ratingsCount > 0) {
            console.log('⚠️  Both review tables have data - potential overlap');
        }

        // Check if activity_logs and notifications serve similar purposes
        const activityCount = await ActivityLog.count();
        const notificationCount = await Notification.count();
        
        console.log(`\n📊 Activity Logs: ${activityCount} records`);
        console.log(`🔔 Notifications: ${notificationCount} records`);
        
        if (activityCount > 0 && notificationCount > 0) {
            console.log('⚠️  Both activity tracking tables have data - potential overlap');
        }

        // 4. CHECK FOR SIMILAR FIELD STRUCTURES
        console.log('\n\n🏗️  TABLE STRUCTURE ANALYSIS');
        console.log('-' .repeat(40));

        // Check if any tables have similar purposes but different names
        const similarPurposes = [
            {
                name: 'Assessment Tracking',
                tables: ['assessments', 'assessment_reviews'],
                description: 'Both track assessment data'
            },
            {
                name: 'User Relationships', 
                tables: ['users', 'psychologist_patients'],
                description: 'Both manage user connections'
            },
            {
                name: 'Communication',
                tables: ['chats', 'notifications', 'call_requests'],
                description: 'All handle user communication'
            },
            {
                name: 'Feedback System',
                tables: ['assessment_reviews', 'review_ratings'],
                description: 'Both collect user feedback'
            }
        ];

        similarPurposes.forEach(group => {
            console.log(`\n📋 ${group.name}:`);
            console.log(`   Purpose: ${group.description}`);
            console.log(`   Tables: ${group.tables.join(', ')}`);
        });

        // 5. RECOMMENDATIONS
        console.log('\n\n💡 DUPLICATE/REDUNDANCY RECOMMENDATIONS');
        console.log('-' .repeat(40));

        let recommendations = [];

        // Check for assessment_reviews vs review_ratings
        if (reviewsCount > 0 && ratingsCount > 0) {
            recommendations.push('🔍 Review assessment_reviews vs review_ratings - may serve similar purposes');
        }

        // Check for activity_logs vs notifications
        if (activityCount > 0 && notificationCount > 0) {
            recommendations.push('🔍 Review activity_logs vs notifications - may track similar events');
        }

        // Check for multiple communication tables
        if (communicationTables.length > 3) {
            recommendations.push('🔍 Consider consolidating communication tables (chats, notifications, call_requests)');
        }

        if (recommendations.length === 0) {
            console.log('✅ No obvious duplicates found - table structure looks good!');
        } else {
            recommendations.forEach((rec, index) => {
                console.log(`${index + 1}. ${rec}`);
            });
        }

        // 6. SUMMARY
        console.log('\n\n📊 SUMMARY');
        console.log('=' .repeat(80));
        console.log(`Total Tables: ${allTables.length}`);
        console.log(`Assessment Tables: ${assessmentTables.length}`);
        console.log(`Relationship Tables: ${relationshipTables.length}`);
        console.log(`Communication Tables: ${communicationTables.length}`);
        console.log(`Potential Overlaps: ${recommendations.length}`);

        console.log('\n✅ Duplicate table analysis complete!');

    } catch (error) {
        console.error('❌ Error checking for duplicate tables:', error);
    } finally {
        await sequelize.close();
    }
}

checkDuplicateTables();
