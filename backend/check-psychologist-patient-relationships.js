const sequelize = require('./config/database');

async function checkPsychologistPatientRelationships() {
    try {
        console.log('Checking psychologist-patient relationships...');
        
        // Check if PsychologistPatient table exists
        const [tables] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'student_mental_health' 
            AND TABLE_NAME = 'PsychologistPatients'
        `);
        
        if (tables.length === 0) {
            console.log('❌ PsychologistPatients table does not exist');
            return;
        }
        
        console.log('✅ PsychologistPatients table exists');
        
        // Get all relationships
        const [relationships] = await sequelize.query(`
            SELECT 
                pp.psychologistId,
                pp.studentId,
                p.firstName as psychologistFirstName,
                p.lastName as psychologistLastName,
                s.firstName as studentFirstName,
                s.lastName as studentLastName
            FROM PsychologistPatients pp
            LEFT JOIN Users p ON pp.psychologistId = p.id
            LEFT JOIN Users s ON pp.studentId = s.id
            ORDER BY pp.psychologistId, pp.studentId
        `);
        
        console.log('\nPsychologist-Patient Relationships:');
        if (relationships.length === 0) {
            console.log('No relationships found');
        } else {
            relationships.forEach(rel => {
                console.log(`- Psychologist ${rel.psychologistFirstName} ${rel.psychologistLastName} (ID: ${rel.psychologistId}) -> Student ${rel.studentFirstName} ${rel.studentLastName} (ID: ${rel.studentId})`);
            });
        }
        
        // Get all users with their roles
        const [users] = await sequelize.query(`
            SELECT id, firstName, lastName, email, role
            FROM Users
            WHERE role IN ('psychologist', 'student')
            ORDER BY role, firstName, lastName
        `);
        
        console.log('\nUsers by role:');
        const psychologists = users.filter(u => u.role === 'psychologist');
        const students = users.filter(u => u.role === 'student');
        
        console.log('\nPsychologists:');
        psychologists.forEach(p => {
            console.log(`- ${p.firstName} ${p.lastName} (ID: ${p.id}, Email: ${p.email})`);
        });
        
        console.log('\nStudents:');
        students.forEach(s => {
            console.log(`- ${s.firstName} ${s.lastName} (ID: ${s.id}, Email: ${s.email})`);
        });
        
        console.log('\n🎉 Relationship check completed!');
        
    } catch (error) {
        console.error('Error checking relationships:', error);
    } finally {
        await sequelize.close();
    }
}

// Run the function
checkPsychologistPatientRelationships();



