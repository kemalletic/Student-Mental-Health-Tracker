const sequelize = require('./config/database');

async function addMissingTables() {
    try {
        console.log('Adding missing assessment tables...');
        
        // Check if assessment_questions table exists
        const [tables] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'student_mental_health' 
            AND TABLE_NAME = 'assessment_questions'
        `);
        
        if (tables.length === 0) {
            console.log('Creating assessment_questions table...');
            await sequelize.query(`
                CREATE TABLE assessment_questions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    assessmentId INT NOT NULL,
                    type ENUM('scale', 'text', 'multiple_choice') NOT NULL,
                    questionText TEXT NOT NULL,
                    \`order\` INT NOT NULL,
                    isRequired BOOLEAN DEFAULT TRUE,
                    scaleMin INT,
                    scaleMax INT,
                    scaleLabels JSON,
                    options JSON,
                    riskWeight INT DEFAULT 1,
                    criticalThreshold INT,
                    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE
                )
            `);
            console.log('✅ Assessment_questions table created');
        } else {
            console.log('✅ Assessment_questions table already exists');
        }
        
        // Check if assessment_answers table exists
        const [answerTables] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'student_mental_health' 
            AND TABLE_NAME = 'assessment_answers'
        `);
        
        if (answerTables.length === 0) {
            console.log('Creating assessment_answers table...');
            await sequelize.query(`
                CREATE TABLE assessment_answers (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    assessmentId INT NOT NULL,
                    questionId INT NOT NULL,
                    studentId INT NOT NULL,
                    answerValue TEXT,
                    scaleValue INT,
                    textResponse TEXT,
                    answeredAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE,
                    FOREIGN KEY (questionId) REFERENCES assessment_questions(id) ON DELETE CASCADE,
                    FOREIGN KEY (studentId) REFERENCES users(id)
                )
            `);
            console.log('✅ Assessment_answers table created');
        } else {
            console.log('✅ Assessment_answers table already exists');
        }
        
        console.log('\n🎉 All missing tables added successfully!');
        
    } catch (error) {
        console.error('Error adding missing tables:', error);
    } finally {
        await sequelize.close();
    }
}

// Run the function
addMissingTables();



