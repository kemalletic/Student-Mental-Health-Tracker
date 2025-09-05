const sequelize = require('./config/database');

async function fixNotificationType() {
    try {
        console.log('🔧 Fixing notification type column...');
        
        // Update the ENUM to include the new call-related types
        await sequelize.query(`
            ALTER TABLE Notifications 
            MODIFY COLUMN type ENUM(
                'assessment_assigned', 
                'assessment_completed', 
                'high_risk_assessment', 
                'appointment_scheduled', 
                'appointment_confirmed', 
                'appointment_cancelled', 
                'appointment_updated', 
                'call_request', 
                'call_response', 
                'call_cancelled', 
                'general'
            ) NOT NULL;
        `);
        
        console.log('✅ Notification type column updated successfully');
        
    } catch (error) {
        console.error('❌ Error updating notification type:', error.message);
        
        // If the above fails, try a different approach
        try {
            console.log('🔄 Trying alternative approach...');
            
            // Drop and recreate the column
            await sequelize.query(`
                ALTER TABLE Notifications 
                DROP COLUMN type;
            `);
            
            await sequelize.query(`
                ALTER TABLE Notifications 
                ADD COLUMN type ENUM(
                    'assessment_assigned', 
                    'assessment_completed', 
                    'high_risk_assessment', 
                    'appointment_scheduled', 
                    'appointment_confirmed', 
                    'appointment_cancelled', 
                    'appointment_updated', 
                    'call_request', 
                    'call_response', 
                    'call_cancelled', 
                    'general'
                ) NOT NULL AFTER userId;
            `);
            
            console.log('✅ Notification type column recreated successfully');
            
        } catch (error2) {
            console.error('❌ Alternative approach also failed:', error2.message);
        }
    } finally {
        await sequelize.close();
    }
}

fixNotificationType();
