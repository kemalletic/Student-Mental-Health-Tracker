const sequelize = require('./config/database');

async function recreateAssessmentTables() {
    try {
        console.log('Recreating assessment tables with correct structure...');
        
        // Drop existing tables in correct order (due to foreign keys)
        console.log('Dropping existing tables...');
        await sequelize.query('DROP TABLE IF EXISTS assessment_answers');
        await sequelize.query('DROP TABLE IF EXISTS assessment_questions');
        await sequelize.query('DROP TABLE IF EXISTS assessments');
        console.log('✅ Old tables dropped');
        
        // Create new tables with correct structure
        console.log('\nCreating new assessments table...');
        await sequelize.query(`
            CREATE TABLE assessments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                psychologistId INT NOT NULL,
                studentId INT NOT NULL,
                status ENUM('draft', 'active', 'completed', 'archived') DEFAULT 'draft',
                totalScore INT,
                maxPossibleScore INT,
                mentalHealthState ENUM('excellent', 'good', 'moderate', 'concerning', 'critical'),
                completedAt DATETIME,
                isCritical BOOLEAN DEFAULT FALSE,
                notificationSent BOOLEAN DEFAULT FALSE,
                createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (psychologistId) REFERENCES Users(id),
                FOREIGN KEY (studentId) REFERENCES Users(id)
            )
        `);
        console.log('✅ Assessments table created');
        
        console.log('\nCreating new assessment_questions table...');
        await sequelize.query(`
            CREATE TABLE assessment_questions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                assessmentId INT NOT NULL,
                questionText TEXT NOT NULL,
                questionType ENUM('multiple_choice', 'scale', 'text', 'yes_no') DEFAULT 'scale',
                options JSON,
                maxScore INT NOT NULL,
                order INT NOT NULL,
                category VARCHAR(255),
                isRequired BOOLEAN DEFAULT TRUE,
                createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE
            )
        `);
        console.log('✅ Assessment_questions table created');
        
        console.log('\nCreating new assessment_answers table...');
        await sequelize.query(`
            CREATE TABLE assessment_answers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                assessmentId INT NOT NULL,
                questionId INT NOT NULL,
                studentId INT NOT NULL,
                answer TEXT NOT NULL,
                score INT,
                maxScore INT NOT NULL,
                answeredAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE,
                FOREIGN KEY (questionId) REFERENCES assessment_questions(id) ON DELETE CASCADE,
                FOREIGN KEY (studentId) REFERENCES Users(id)
            )
        `);
        console.log('✅ Assessment_answers table created');
        
        console.log('\n🎉 All tables recreated successfully!');
        
        // Create a sample assessment for testing
        console.log('\nCreating sample assessment...');
        await sequelize.query(`
            INSERT INTO assessments (title, description, psychologistId, studentId, status, maxPossibleScore) 
            VALUES ('Mental Health Check-in', 'A quick assessment to check your current mental health state', 1, 2, 'active', 30)
        `);
        
        const [assessmentResult] = await sequelize.query('SELECT LAST_INSERT_ID() as id');
        const assessmentId = assessmentResult[0].id;
        console.log('✅ Sample assessment created with ID:', assessmentId);
        
        // Create sample questions
        const sampleQuestions = [
            ['How would you rate your overall mood today?', 'scale', 10, 1, 'mood'],
            ['How well did you sleep last night?', 'scale', 10, 2, 'sleep'],
            ['How would you rate your stress level?', 'scale', 10, 3, 'stress']
        ];
        
        for (const [text, type, maxScore, order, category] of sampleQuestions) {
            await sequelize.query(`
                INSERT INTO assessment_questions (assessmentId, questionText, questionType, maxScore, \`order\`, category) 
                VALUES (?, ?, ?, ?, ?, ?)
            `, { replacements: [assessmentId, text, type, maxScore, order, category] });
        }
        
        console.log('✅ Sample questions created');
        console.log('\n🎯 Assessment system ready for testing!');
        console.log('Assessment ID:', assessmentId);
        console.log('Student ID: 2');
        
    } catch (error) {
        console.error('❌ Error recreating tables:', error);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

recreateAssessmentTables(); 