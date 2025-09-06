const User = require('./models/User');
const ActivityLog = require('./models/ActivityLog');
const PsychologistPatient = require('./models/PsychologistPatient');
const Appointment = require('./models/Appointment');
const Assessment = require('./models/Assessment');
const CallRequest = require('./models/CallRequest');
const Chat = require('./models/Chat');
const Notification = require('./models/Notification');

async function debugDeleteUser() {
    try {
        const userId = 339;
        console.log('🔍 Debugging user deletion for ID:', userId);
        
        // Check if user exists
        const user = await User.findByPk(userId);
        if (!user) {
            console.log('❌ User not found');
            return;
        }
        
        console.log('✅ User found:', {
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName
        });
        
        // Check for related records that might prevent deletion
        console.log('🔍 Checking for related records...');
        
        // Check PsychologistPatient relationships
        const psychologistRelations = await PsychologistPatient.findAll({
            where: { psychologistId: userId }
        });
        console.log('Psychologist relationships (as psychologist):', psychologistRelations.length);
        
        const patientRelations = await PsychologistPatient.findAll({
            where: { studentId: userId }
        });
        console.log('Patient relationships (as student):', patientRelations.length);
        
        // Check Appointments
        const appointments = await Appointment.findAll({
            where: { 
                [require('sequelize').Op.or]: [
                    { studentId: userId },
                    { psychologistId: userId }
                ]
            }
        });
        console.log('Appointments:', appointments.length);
        
        // Check Assessments
        const assessments = await Assessment.findAll({
            where: { 
                [require('sequelize').Op.or]: [
                    { studentId: userId },
                    { psychologistId: userId }
                ]
            }
        });
        console.log('Assessments:', assessments.length);
        
        // Check CallRequests
        const callRequests = await CallRequest.findAll({
            where: { 
                [require('sequelize').Op.or]: [
                    { studentId: userId },
                    { psychologistId: userId }
                ]
            }
        });
        console.log('Call requests:', callRequests.length);
        
        // Check Chats
        const chats = await Chat.findAll({
            where: { 
                [require('sequelize').Op.or]: [
                    { studentId: userId },
                    { psychologistId: userId }
                ]
            }
        });
        console.log('Chats:', chats.length);
        
        // Check Notifications
        const notifications = await Notification.findAll({
            where: { userId: userId }
        });
        console.log('Notifications:', notifications.length);
        
        // Check ActivityLogs
        const activityLogs = await ActivityLog.findAll({
            where: { userId: userId }
        });
        console.log('Activity logs:', activityLogs.length);
        
        console.log('🔧 Attempting to delete user...');
        
        // Try to delete the user
        await user.destroy();
        console.log('✅ User deleted successfully');
        
    } catch (error) {
        console.error('❌ Error during deletion:', error);
        console.error('Error message:', error.message);
        console.error('Error name:', error.name);
        console.error('Stack trace:', error.stack);
    }
}

// Run the debug
debugDeleteUser().then(() => {
    console.log('Debug completed');
    process.exit(0);
}).catch(error => {
    console.error('Debug error:', error);
    process.exit(1);
});
