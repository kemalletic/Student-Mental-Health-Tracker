const sequelize = require('./config/database');

async function adaptModelsToExistingTables() {
    try {
        console.log('Adapting models to existing database structure...');
        
        // Check what columns actually exist in the assessments table
        const [columns] = await sequelize.query("DESCRIBE assessments");
        console.log('\nExisting assessments table columns:');
        columns.forEach(col => {
            console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
        });
        
        // Check what columns exist in assessment_questions table
        const [questionColumns] = await sequelize.query("DESCRIBE assessment_questions");
        console.log('\nExisting assessment_questions table columns:');
        questionColumns.forEach(col => {
            console.log(`- ${col.Field}: ${col.Type} (${col.Null === 'YES' ? 'NULL' : 'NOT NULL'})`);
        });
        
        // Now let's create a sample assessment using the existing structure
        console.log('\nCreating sample assessment using existing table structure...');
        
        // Insert into assessments table using existing columns
        await sequelize.query(`
            INSERT INTO assessments (type, assessmentType, psychologistId, studentId, score, notes, responses) 
            VALUES ('Mental Health Check-in', 'psychologist', 1, 2, NULL, 'A quick assessment to check your current mental health state', '{}')
        `);
        
        const [assessmentResult] = await sequelize.query('SELECT LAST_INSERT_ID() as id');
        const assessmentId = assessmentResult[0].id;
        console.log('✅ Sample assessment created with ID:', assessmentId);
        
        // Insert questions using existing structure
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
        console.log('\n🎯 Assessment system ready for testing with existing table structure!');
        console.log('Assessment ID:', assessmentId);
        console.log('Student ID: 2');
        
        // Test the query that was failing
        console.log('\nTesting the query that was failing...');
        const [testResult] = await sequelize.query(`
            SELECT 
                a.id, 
                a.type as title, 
                a.notes as description, 
                a.psychologistId, 
                a.studentId, 
                a.assessmentType as status, 
                a.score as totalScore, 
                NULL as maxPossibleScore,
                NULL as mentalHealthState,
                NULL as completedAt,
                FALSE as isCritical,
                FALSE as notificationSent,
                a.createdAt, 
                a.updatedAt,
                q.id as questionId,
                q.questionText,
                q.questionType,
                q.maxScore,
                q.category
            FROM assessments a
            LEFT JOIN assessment_questions q ON a.id = q.assessmentId
            WHERE a.studentId = ? AND a.assessmentType = 'psychologist'
            ORDER BY a.createdAt DESC
        `, { replacements: [2] });
        
        console.log('✅ Query test successful! Found', testResult.length, 'results');
        if (testResult.length > 0) {
            console.log('Sample result:', {
                id: testResult[0].id,
                title: testResult[0].title,
                description: testResult[0].description,
                studentId: testResult[0].studentId
            });
        }
        
    } catch (error) {
        console.error('❌ Error adapting models:', error);
    } finally {
        await sequelize.close();
        console.log('\nDatabase connection closed');
    }
}

adaptModelsToExistingTables(); 