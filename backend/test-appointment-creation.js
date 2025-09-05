const sequelize = require('./config/database');
const Appointment = require('./models/Appointment');

async function testAppointmentCreation() {
    try {
        console.log('Testing appointment creation...');
        
        // Test data
        const testAppointment = {
            psychologistId: 3, // Cok Cok
            studentId: 2, // Tarik Coralic
            date: '2025-10-03',
            time: '02:03',
            duration: 60,
            type: 'initial',
            notes: 'Test appointment',
            location: 'video_call',
            status: 'scheduled'
        };
        
        console.log('Test appointment data:', testAppointment);
        
        // Try to create the appointment
        const appointment = await Appointment.create(testAppointment);
        
        console.log('✅ Appointment created successfully:', appointment.toJSON());
        
        // Clean up - delete the test appointment
        await appointment.destroy();
        console.log('✅ Test appointment cleaned up');
        
    } catch (error) {
        console.error('❌ Error creating appointment:', error);
        
        // Check if it's a validation error
        if (error.name === 'SequelizeValidationError') {
            console.log('Validation errors:');
            error.errors.forEach(err => {
                console.log(`- ${err.path}: ${err.message}`);
            });
        }
        
        // Check if it's a foreign key constraint error
        if (error.name === 'SequelizeForeignKeyConstraintError') {
            console.log('Foreign key constraint error:', error.message);
        }
    } finally {
        await sequelize.close();
    }
}

// Run the test
testAppointmentCreation();



