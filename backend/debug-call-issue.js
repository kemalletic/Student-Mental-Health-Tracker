const sequelize = require('./config/database');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');
const CallRequest = require('./models/CallRequest');

async function debugCallIssue() {
    try {
        console.log('🔍 Debugging Call System Issues...\n');

        // Check database connection
        await sequelize.authenticate();
        console.log('✅ Database connection successful');

        // Check if users exist
        const students = await User.findAll({
            where: { role: 'student' },
            attributes: ['id', 'firstName', 'lastName', 'email']
        });
        console.log(`\n📊 Found ${students.length} students:`);
        students.forEach(student => {
            console.log(`   - ID: ${student.id}, Name: ${student.firstName} ${student.lastName}, Email: ${student.email}`);
        });

        const psychologists = await User.findAll({
            where: { role: 'psychologist' },
            attributes: ['id', 'firstName', 'lastName', 'email']
        });
        console.log(`\n👨‍⚕️ Found ${psychologists.length} psychologists:`);
        psychologists.forEach(psychologist => {
            console.log(`   - ID: ${psychologist.id}, Name: ${psychologist.firstName} ${psychologist.lastName}, Email: ${psychologist.email}`);
        });

        // Check psychologist-student relationships
        const relationships = await PsychologistPatient.findAll({
            include: [
                {
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName']
                },
                {
                    model: User,
                    as: 'psychologist',
                    attributes: ['id', 'firstName', 'lastName']
                }
            ]
        });
        console.log(`\n🔗 Found ${relationships.length} psychologist-student relationships:`);
        relationships.forEach(rel => {
            console.log(`   - Student: ${rel.student.firstName} ${rel.student.lastName} (ID: ${rel.student.id})`);
            console.log(`     Psychologist: ${rel.psychologist.firstName} ${rel.psychologist.lastName} (ID: ${rel.psychologist.id})`);
        });

        // Check existing call requests
        const callRequests = await CallRequest.findAll({
            include: [
                {
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName']
                },
                {
                    model: User,
                    as: 'psychologist',
                    attributes: ['id', 'firstName', 'lastName']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 10
        });
        console.log(`\n📞 Recent call requests (${callRequests.length}):`);
        callRequests.forEach(call => {
            console.log(`   - Call ID: ${call.callId}`);
            console.log(`     Student: ${call.student.firstName} ${call.student.lastName}`);
            console.log(`     Psychologist: ${call.psychologist.firstName} ${call.psychologist.lastName}`);
            console.log(`     Status: ${call.status}`);
            console.log(`     Created: ${call.createdAt}`);
            console.log('');
        });

        // Test call initiation for first student-psychologist pair
        if (relationships.length > 0) {
            const firstRel = relationships[0];
            console.log(`\n🧪 Testing call initiation for:`);
            console.log(`   Student: ${firstRel.student.firstName} ${firstRel.student.lastName} (ID: ${firstRel.student.id})`);
            console.log(`   Psychologist: ${firstRel.psychologist.firstName} ${firstRel.psychologist.lastName} (ID: ${firstRel.psychologist.id})`);

            // Check if there are any pending calls
            const pendingCalls = await CallRequest.findAll({
                where: {
                    studentId: firstRel.student.id,
                    psychologistId: firstRel.psychologist.id,
                    status: 'pending'
                }
            });

            if (pendingCalls.length > 0) {
                console.log(`   ⚠️  Found ${pendingCalls.length} pending call(s) - this might prevent new calls`);
                pendingCalls.forEach(call => {
                    console.log(`     - Call ID: ${call.callId}, Created: ${call.createdAt}`);
                });
            } else {
                console.log(`   ✅ No pending calls found - call initiation should work`);
            }
        } else {
            console.log(`\n❌ No psychologist-student relationships found!`);
            console.log(`   This is likely the cause of the call initiation failure.`);
            console.log(`   You need to create relationships between students and psychologists.`);
        }

        console.log('\n🎯 Debug Summary:');
        console.log(`   - Database: ✅ Connected`);
        console.log(`   - Students: ${students.length}`);
        console.log(`   - Psychologists: ${psychologists.length}`);
        console.log(`   - Relationships: ${relationships.length}`);
        console.log(`   - Recent Calls: ${callRequests.length}`);

        if (relationships.length === 0) {
            console.log('\n💡 Solution: Create psychologist-student relationships');
            console.log('   You can do this through the admin panel or by adding patients to psychologists.');
        }

    } catch (error) {
        console.error('❌ Debug failed:', error.message);
        console.error('Stack trace:', error.stack);
    } finally {
        await sequelize.close();
    }
}

debugCallIssue();
