const express = require('express');
const { setupAssociations } = require('./config/associations');
const sequelize = require('./config/database');

// Import models
require('./models/User');
require('./models/Assessment');
require('./models/AssessmentReview');
require('./models/Appointment');
require('./models/PsychologistPatient');

async function debugDashboard() {
    try {
        console.log('🔧 Setting up associations...');
        setupAssociations();
        
        console.log('🔌 Testing database connection...');
        await sequelize.authenticate();
        console.log('✅ Database connected successfully');
        
        console.log('📊 Testing basic queries...');
        
        // Test PsychologistPatient count
        const PsychologistPatient = require('./models/PsychologistPatient');
        const totalPatients = await PsychologistPatient.count({
            where: { psychologistId: 1 }
        });
        console.log('✅ Total patients query works:', totalPatients);
        
        // Test Assessment query
        const Assessment = require('./models/Assessment');
        const AssessmentReview = require('./models/AssessmentReview');
        
        const completedAssessments = await Assessment.findAll({
            where: { 
                psychologistId: 1,
                status: 'completed'
            },
            include: [{
                model: AssessmentReview,
                as: 'review',
                required: false
            }]
        });
        console.log('✅ Assessment query works:', completedAssessments.length, 'assessments found');
        
        console.log('🎉 All queries working successfully!');
        
    } catch (error) {
        console.error('❌ Error in debug:', error);
        console.error('Stack trace:', error.stack);
    } finally {
        await sequelize.close();
    }
}

debugDashboard();
