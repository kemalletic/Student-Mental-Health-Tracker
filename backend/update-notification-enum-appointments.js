const { DataTypes } = require('sequelize');
const sequelize = require('./config/database');

async function updateNotificationEnum() {
    try {
        console.log('🔄 Updating notification type enum to include appointment types...');
        
        // Get the query interface
        const queryInterface = sequelize.getQueryInterface();
        
        // Update the enum to include the new appointment types
        await queryInterface.changeColumn('notifications', 'type', {
            type: DataTypes.ENUM(
                'assessment_assigned', 
                'assessment_completed', 
                'high_risk_assessment', 
                'appointment_scheduled', 
                'appointment_confirmed', 
                'appointment_cancelled', 
                'appointment_completed', 
                'appointment_updated', 
                'appointment_rescheduled', 
                'call_request', 
                'call_response', 
                'call_cancelled', 
                'meeting_link', 
                'general'
            ),
            allowNull: false
        });
        
        console.log('✅ Notification type enum updated successfully!');
        console.log('📋 Added appointment types: appointment_completed, appointment_rescheduled');
        
    } catch (error) {
        console.error('❌ Error updating notification enum:', error);
        
        // If the error is about enum values already existing, that's okay
        if (error.message.includes('already exists') || error.message.includes('duplicate')) {
            console.log('ℹ️  Enum values already exist, continuing...');
        } else {
            throw error;
        }
    }
}

// Run the update
updateNotificationEnum()
    .then(() => {
        console.log('🎉 Notification enum update completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Failed to update notification enum:', error);
        process.exit(1);
    });