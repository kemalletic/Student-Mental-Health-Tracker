const sequelize = require('./config/database');
const Assessment = require('./models/Assessment');
const Question = require('./models/Question');
const User = require('./models/User');
const PsychologistPatient = require('./models/PsychologistPatient');

async function createSampleAssessment() {
    try {
        console.log('Creating sample mental health assessment...');
        
        // Find a psychologist and student (assuming they exist)
        const psychologist = await User.findOne({ where: { role: 'psychologist' } });
        const student = await User.findOne({ where: { role: 'student' } });
        
        if (!psychologist) {
            console.log('No psychologist found. Please create a psychologist user first.');
            return;
        }
        
        if (!student) {
            console.log('No student found. Please create a student user first.');
            return;
        }
        
        // Create psychologist-patient relationship if it doesn't exist
        const existingRelationship = await PsychologistPatient.findOne({
            where: { psychologistId: psychologist.id, studentId: student.id }
        });
        
        if (!existingRelationship) {
            await PsychologistPatient.create({
                psychologistId: psychologist.id,
                studentId: student.id
            });
            console.log('✓ Psychologist-patient relationship created');
        }
        
        // Create sample assessment
        const sampleAssessment = await Assessment.create({
            title: 'Weekly Mental Health Check-in',
            description: 'A comprehensive assessment to monitor your mental health status and identify any areas of concern.',
            studentId: student.id,
            psychologistId: psychologist.id,
            status: 'active',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
            isUrgent: false
        });
        
        console.log('✓ Sample assessment created with ID:', sampleAssessment.id);
        
        // Create sample questions
        const sampleQuestions = [
            {
                assessmentId: sampleAssessment.id,
                type: 'scale',
                questionText: 'Over the past week, how often have you felt down, depressed, or hopeless?',
                order: 1,
                isRequired: true,
                scaleMin: 1,
                scaleMax: 5,
                scaleLabels: {
                    '1': 'Not at all',
                    '2': 'Several days',
                    '3': 'More than half the days',
                    '4': 'Nearly every day',
                    '5': 'Every day'
                },
                riskWeight: 3,
                criticalThreshold: 4
            },
            {
                assessmentId: sampleAssessment.id,
                type: 'scale',
                questionText: 'Over the past week, how often have you had thoughts that you would be better off dead or of hurting yourself in some way?',
                order: 2,
                isRequired: true,
                scaleMin: 1,
                scaleMax: 5,
                scaleLabels: {
                    '1': 'Not at all',
                    '2': 'Several days',
                    '3': 'More than half the days',
                    '4': 'Nearly every day',
                    '5': 'Every day'
                },
                riskWeight: 5,
                criticalThreshold: 3
            },
            {
                assessmentId: sampleAssessment.id,
                type: 'scale',
                questionText: 'Over the past week, how often have you had trouble falling or staying asleep, or sleeping too much?',
                order: 3,
                isRequired: true,
                scaleMin: 1,
                scaleMax: 5,
                scaleLabels: {
                    '1': 'Not at all',
                    '2': 'Several days',
                    '3': 'More than half the days',
                    '4': 'Nearly every day',
                    '5': 'Every day'
                },
                riskWeight: 2,
                criticalThreshold: 4
            },
            {
                assessmentId: sampleAssessment.id,
                type: 'scale',
                questionText: 'Over the past week, how often have you felt nervous, anxious, or on edge?',
                order: 4,
                isRequired: true,
                scaleMin: 1,
                scaleMax: 5,
                scaleLabels: {
                    '1': 'Not at all',
                    '2': 'Several days',
                    '3': 'More than half the days',
                    '4': 'Nearly every day',
                    '5': 'Every day'
                },
                riskWeight: 2,
                criticalThreshold: 4
            },
            {
                assessmentId: sampleAssessment.id,
                type: 'text',
                questionText: 'Please describe your current mood and any significant events or thoughts that have affected you this week.',
                order: 5,
                isRequired: false,
                riskWeight: 2
            },
            {
                assessmentId: sampleAssessment.id,
                type: 'multiple_choice',
                questionText: 'Have you been able to maintain your daily routine and responsibilities this week?',
                order: 6,
                isRequired: true,
                options: [
                    { text: 'Yes, completely', value: 1 },
                    { text: 'Mostly, with some difficulty', value: 2 },
                    { text: 'Somewhat, with significant difficulty', value: 3 },
                    { text: 'No, I have been unable to function normally', value: 4 }
                ],
                riskWeight: 3
            }
        ];
        
        for (const questionData of sampleQuestions) {
            await Question.create(questionData);
        }
        
        console.log('✓ Sample questions created');
        
        console.log('\n🎯 Sample assessment created successfully!');
        console.log(`Assessment ID: ${sampleAssessment.id}`);
        console.log(`Student: ${student.firstName} ${student.lastName}`);
        console.log(`Psychologist: ${psychologist.firstName} ${psychologist.lastName}`);
        console.log(`Questions: ${sampleQuestions.length}`);
        
        // Close database connection
        await sequelize.close();
        
    } catch (error) {
        console.error('Error creating sample assessment:', error);
        process.exit(1);
    }
}

// Run the function
createSampleAssessment(); 