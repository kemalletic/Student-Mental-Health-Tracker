const sequelize = require('./config/database');

async function checkStudentAssessments() {
    try {
        console.log('Checking student assessments...');
        
        // Check all assessments
        const [assessments] = await sequelize.query(`
            SELECT 
                a.id,
                a.title,
                a.studentId,
                a.psychologistId,
                a.status,
                a.createdAt,
                u1.firstName as studentFirstName,
                u1.lastName as studentLastName,
                u2.firstName as psychologistFirstName,
                u2.lastName as psychologistLastName
            FROM assessments a
            LEFT JOIN users u1 ON a.studentId = u1.id
            LEFT JOIN users u2 ON a.psychologistId = u2.id
            ORDER BY a.createdAt DESC
        `);
        
        console.log('\nAll assessments:');
        assessments.forEach(assessment => {
            console.log(`- ID: ${assessment.id}, Title: "${assessment.title}", Student: ${assessment.studentFirstName} ${assessment.studentLastName} (${assessment.studentId}), Status: ${assessment.status}, Psychologist: ${assessment.psychologistFirstName} ${assessment.psychologistLastName}`);
        });
        
        // Check active assessments for student ID 2
        const [activeAssessments] = await sequelize.query(`
            SELECT 
                a.id,
                a.title,
                a.studentId,
                a.status
            FROM assessments a
            WHERE a.studentId = 2 AND a.status = 'active'
        `);
        
        console.log('\nActive assessments for student ID 2:');
        if (activeAssessments.length === 0) {
            console.log('No active assessments found for student ID 2');
        } else {
            activeAssessments.forEach(assessment => {
                console.log(`- ID: ${assessment.id}, Title: "${assessment.title}", Status: ${assessment.status}`);
            });
        }
        
    } catch (error) {
        console.error('Error checking assessments:', error);
    } finally {
        await sequelize.close();
    }
}

checkStudentAssessments();



