const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const Question = require('./models/Question');
const Answer = require('./models/Answer');
const AssessmentReview = require('./models/AssessmentReview');

async function createAssessmentTables() {
    try {
        console.log('Creating assessment system tables...');
        
        // Sync all models with database
        await Assessment.sync({ force: true });
        console.log('✓ Assessment table created');
        
        await Question.sync({ force: true });
        console.log('✓ Question table created');
        
        await Answer.sync({ force: true });
        console.log('✓ Answer table created');
        
        await AssessmentReview.sync({ force: true });
        console.log('✓ AssessmentReview table created');
        
        console.log('\nAll assessment system tables created successfully!');
        
        // Close database connection
        await sequelize.close();
        
    } catch (error) {
        console.error('Error creating assessment tables:', error);
        process.exit(1);
    }
}

// Run the function
createAssessmentTables(); 