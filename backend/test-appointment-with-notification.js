const sequelize = require('./config/database');
const Appointment = require('./models/Appointment');
const Notification = require('./models/Notification');

async function testAppointmentWithNotification() {
    try {
        console.log('Testing appointment creation with notification...');
        
        // Test data
        const testAppointment = {
            psychologistId: 3, // Cok Cok
            studentId: 2, // Tarik Coralic
            date: '2025-10-02',
            time: '02:04',
            duration: 60,
            type: 'initial',
            notes: 'Test appointment',
            location: 'video_call',
            status: 'scheduled'
        };
        
        console.log('Test appointment data:', testAppointment);
        
        // Try to create the appointment
        const appointment = await Appointment.create(testAppointment);
        console.log('✅ Appointment created successfully:', appointment.id);
        
        // Try to create notification
        const notification = await Notification.create({
            userId: testAppointment.studentId,
            type: 'appointment_scheduled',
            title: 'New Appointment Scheduled',
            message: `You have a new appointment scheduled for ${testAppointment.date} at ${testAppointment.time}`,
            data: {
                appointmentId: appointment.id,
                psychologistId: testAppointment.psychologistId,
                date: testAppointment.date,
                time: testAppointment.time,
                duration: testAppointment.duration,
                type: testAppointment.type,
                location: testAppointment.location
            },
            isRead: false
        });
        
        console.log('✅ Notification created successfully:', notification.id);
        
        // Clean up
        await notification.destroy();
        await appointment.destroy();
        console.log('✅ Test data cleaned up');
        
    } catch (error) {
        console.error('❌ Error:', error);
        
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
testAppointmentWithNotification();



