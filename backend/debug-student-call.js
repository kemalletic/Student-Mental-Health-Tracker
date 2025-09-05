const sequelize = require('./config/database');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');

// Set up associations
const { setupAssociations } = require('./config/associations');
setupAssociations();

async function debugStudentCall() {
    try {
        console.log('🔍 Debugging Student Call Issue...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Check students and their assigned psychologists
        const students = await User.findAll({
            where: { role: 'student' },
            attributes: ['id', 'firstName', 'lastName', 'email'],
            include: [{
                model: PsychologistPatient,
                as: 'studentRelations',
                include: [{
                    model: User,
                    as: 'psychologist',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            }]
        });

        console.log(`\n📊 Students and their psychologists:`);
        students.forEach(student => {
            console.log(`\n👨‍🎓 Student: ${student.firstName} ${student.lastName} (ID: ${student.id})`);
            if (student.studentRelations && student.studentRelations.length > 0) {
                student.studentRelations.forEach(rel => {
                    console.log(`   👨‍⚕️ Assigned Psychologist: ${rel.psychologist.firstName} ${rel.psychologist.lastName} (ID: ${rel.psychologist.id})`);
                });
            } else {
                console.log(`   ❌ No psychologist assigned!`);
            }
        });

        // Test specific student (Tarik Coralic - ID: 2)
        const tarik = students.find(s => s.id === 2);
        if (tarik) {
            console.log(`\n🧪 Testing Tarik Coralic (ID: 2):`);
            if (tarik.studentRelations && tarik.studentRelations.length > 0) {
                const psychologist = tarik.studentRelations[0].psychologist;
                console.log(`   ✅ Has psychologist: ${psychologist.firstName} ${psychologist.lastName} (ID: ${psychologist.id})`);
                
                // Test the exact API call that would be made
                console.log(`\n📞 Test API call parameters:`);
                console.log(`   URL: http://localhost:5000/api/calls/initiate`);
                console.log(`   Method: POST`);
                console.log(`   Headers: Authorization: Bearer ${Buffer.from(JSON.stringify({
                    id: tarik.id,
                    role: 'student',
                    firstName: tarik.firstName,
                    lastName: tarik.lastName
                })).toString('base64')}`);
                console.log(`   Body: { "psychologistId": ${psychologist.id} }`);
            } else {
                console.log(`   ❌ No psychologist assigned to Tarik!`);
                console.log(`   💡 Solution: Assign a psychologist to Tarik through the admin panel`);
            }
        }

        // Check for any pending calls that might block new calls
        const CallRequest = require('./models/CallRequest');
        const pendingCalls = await CallRequest.findAll({
            where: { status: 'pending' },
            attributes: ['id', 'callId', 'studentId', 'psychologistId', 'status', 'createdAt']
        });

        if (pendingCalls.length > 0) {
            console.log(`\n⚠️  Found ${pendingCalls.length} pending calls:`);
            pendingCalls.forEach(call => {
                console.log(`   - Call ID: ${call.callId}, Student: ${call.studentId}, Psychologist: ${call.psychologistId}, Created: ${call.createdAt}`);
            });
            console.log(`   💡 These pending calls might prevent new calls from being initiated`);
        } else {
            console.log(`\n✅ No pending calls found`);
        }

        console.log('\n🎯 Debug Summary:');
        console.log(`   - Students: ${students.length}`);
        console.log(`   - Students with psychologists: ${students.filter(s => s.studentRelations && s.studentRelations.length > 0).length}`);
        console.log(`   - Pending calls: ${pendingCalls.length}`);

        // Recommendations
        console.log('\n💡 Troubleshooting Steps:');
        console.log('1. Check browser console for JavaScript errors');
        console.log('2. Verify you are logged in as a student with an assigned psychologist');
        console.log('3. Check if there are any pending calls blocking new ones');
        console.log('4. Ensure the server is running on http://localhost:5000');
        console.log('5. Check network tab in browser dev tools for failed requests');

    } catch (error) {
        console.error('❌ Debug failed:', error.message);
    } finally {
        await sequelize.close();
    }
}

debugStudentCall();
