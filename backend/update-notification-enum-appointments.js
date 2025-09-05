const sequelize = require('./config/database');

async function updateNotificationEnumForAppointments() {
    try {
        console.log('Updating notifications table enum to include appointment types...');
        
        // First, let's check the current enum values
        const [currentEnum] = await sequelize.query(`
            SELECT COLUMN_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = 'student_mental_health'
            AND TABLE_NAME = 'notifications'
            AND COLUMN_NAME = 'type'
        `);
        
        console.log('Current enum values:', currentEnum[0].COLUMN_TYPE);
        
        // Update the enum to include appointment types
        await sequelize.query(`
            ALTER TABLE notifications 
            MODIFY COLUMN type ENUM('assessment_assigned', 'assessment_completed', 'high_risk_assessment', 'appointment_scheduled', 'appointment_confirmed', 'appointment_cancelled', 'appointment_updated', 'general') NOT NULL
        `);
        
        console.log('✅ Notifications table enum updated successfully');
        
        // Verify the update
        const [updatedEnum] = await sequelize.query(`
            SELECT COLUMN_TYPE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = 'student_mental_health'
            AND TABLE_NAME = 'notifications'
            AND COLUMN_NAME = 'type'
        `);
        
        console.log('Updated enum values:', updatedEnum[0].COLUMN_TYPE);
        
    } catch (error) {
        console.error('Error updating notifications enum:', error);
    } finally {
        await sequelize.close();
    }
}

// Run the function
updateNotificationEnumForAppointments();

