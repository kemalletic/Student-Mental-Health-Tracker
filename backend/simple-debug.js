const sequelize = require('./config/database');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const CallRequest = require('./models/CallRequest');

async function simpleDebug() {
    try {
        console.log('🔍 Simple Call System Debug...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Check users
        const students = await User.findAll({
            where: { role: 'student' },
            attributes: ['id', 'firstName', 'lastName', 'email']
        });
        console.log(`\n📊 Students (${students.length}):`);
        students.forEach(student => {
            console.log(`   - ID: ${student.id}, Name: ${student.firstName} ${student.lastName}`);
        });

        const psychologists = await User.findAll({
            where: { role: 'psychologist' },
            attributes: ['id', 'firstName', 'lastName', 'email']
        });
        console.log(`\n👨‍⚕️ Psychologists (${psychologists.length}):`);
        psychologists.forEach(psychologist => {
            console.log(`   - ID: ${psychologist.id}, Name: ${psychologist.firstName} ${psychologist.lastName}`);
        });

        // Check relationships
        const relationships = await PsychologistPatient.findAll({
            attributes: ['id', 'studentId', 'psychologistId', 'createdAt']
        });
        console.log(`\n🔗 Relationships (${relationships.length}):`);
        relationships.forEach(rel => {
            console.log(`   - Student ID: ${rel.studentId} -> Psychologist ID: ${rel.psychologistId}`);
        });

        // Check call requests
        const calls = await CallRequest.findAll({
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt'],
            order: [['createdAt', 'DESC']],
            limit: 5
        });
        console.log(`\n📞 Recent Calls (${calls.length}):`);
        calls.forEach(call => {
            console.log(`   - Call ID: ${call.callId}, Status: ${call.status}`);
            console.log(`     Student: ${call.studentId}, Psychologist: ${call.psychologistId}`);
        });

        // Test specific scenario
        if (students.length > 0 && psychologists.length > 0) {
            const testStudent = students[0];
            const testPsychologist = psychologists[0];
            
            console.log(`\n🧪 Testing with:`);
            console.log(`   Student: ${testStudent.firstName} ${testStudent.lastName} (ID: ${testStudent.id})`);
            console.log(`   Psychologist: ${testPsychologist.firstName} ${testPsychologist.lastName} (ID: ${testPsychologist.id})`);

            // Check if relationship exists
            const relationship = await PsychologistPatient.findOne({
                where: {
                    studentId: testStudent.id,
                    psychologistId: testPsychologist.id
                }
            });

            if (relationship) {
                console.log(`   ✅ Relationship exists`);
                
                // Check for pending calls
                const pendingCalls = await CallRequest.findAll({
                    where: {
                        studentId: testStudent.id,
                        psychologistId: testPsychologist.id,
                        status: 'pending'
                    }
                });
                
                if (pendingCalls.length > 0) {
                    console.log(`   ⚠️  ${pendingCalls.length} pending call(s) found`);
                } else {
                    console.log(`   ✅ No pending calls - should work`);
                }
            } else {
                console.log(`   ❌ No relationship found - this is the problem!`);
                console.log(`   💡 Solution: Create a relationship between student ${testStudent.id} and psychologist ${testPsychologist.id}`);
            }
        }

        console.log('\n🎯 Summary:');
        console.log(`   - Students: ${students.length}`);
        console.log(`   - Psychologists: ${psychologists.length}`);
        console.log(`   - Relationships: ${relationships.length}`);
        console.log(`   - Recent Calls: ${calls.length}`);

    } catch (error) {
        console.error('❌ Debug failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

simpleDebug();
