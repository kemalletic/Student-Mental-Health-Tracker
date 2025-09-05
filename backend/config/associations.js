const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const ReviewRating = require('../models/ReviewRating');
const Chat = require('../models/Chat');

// Assessment System Models
const Assessment = require('../models/Assessment');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const AssessmentReview = require('../models/AssessmentReview');

// Appointment System Models
const Appointment = require('../models/Appointment');

// Call System Models
const CallRequest = require('../models/CallRequest');

// Define associations
function setupAssociations() {
    // Check if associations are already set up to prevent duplicates
    if (User.associations && User.associations.notifications) {
        console.log('Associations already set up, skipping...');
        return;
    }
    
    // User associations
    User.hasMany(Notification, { 
        foreignKey: 'userId', 
        as: 'notifications' 
    });
    User.hasMany(ActivityLog, { 
        foreignKey: 'userId', 
        as: 'activityLogs' 
    });

    // Assessment System Associations
    User.hasMany(Assessment, { 
        foreignKey: 'studentId', 
        as: 'studentAssessments' 
    });
    User.hasMany(Assessment, { 
        foreignKey: 'psychologistId', 
        as: 'psychologistAssessments' 
    });
    
    Assessment.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });
    Assessment.belongsTo(User, { 
        foreignKey: 'psychologistId', 
        as: 'psychologist' 
    });

    Assessment.hasMany(Question, { 
        foreignKey: 'assessmentId', 
        as: 'questions' 
    });
    Question.belongsTo(Assessment, { 
        foreignKey: 'assessmentId', 
        as: 'assessment' 
    });

    Question.hasMany(Answer, { 
        foreignKey: 'questionId', 
        as: 'answers' 
    });
    Answer.belongsTo(Question, { 
        foreignKey: 'questionId', 
        as: 'question' 
    });

    User.hasMany(Answer, { 
        foreignKey: 'studentId', 
        as: 'studentAnswers' 
    });
    Answer.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });

    Assessment.hasMany(Answer, { 
        foreignKey: 'assessmentId', 
        as: 'answers' 
    });
    Answer.belongsTo(Assessment, { 
        foreignKey: 'assessmentId', 
        as: 'assessment' 
    });

    Assessment.hasOne(AssessmentReview, { 
        foreignKey: 'assessmentId', 
        as: 'review' 
    });
    AssessmentReview.belongsTo(Assessment, { 
        foreignKey: 'assessmentId', 
        as: 'assessment' 
    });

    User.hasMany(AssessmentReview, { 
        foreignKey: 'psychologistId', 
        as: 'assessmentReviewsAsPsychologist' 
    });
    User.hasMany(AssessmentReview, { 
        foreignKey: 'studentId', 
        as: 'assessmentReviewsAsStudent' 
    });
    AssessmentReview.belongsTo(User, { 
        foreignKey: 'psychologistId', 
        as: 'psychologist' 
    });
    AssessmentReview.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });

    // ReviewRating associations
    // Note: Answer model removed, ReviewRating associations may need to be updated
    User.hasMany(ReviewRating, { 
        foreignKey: 'psychologistId', 
        as: 'reviewRatingsAsPsychologist' 
    });

    // PsychologistPatient associations
    PsychologistPatient.belongsTo(User, { 
        foreignKey: 'psychologistId', 
        as: 'psychologist' 
    });
    PsychologistPatient.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });
    
    // User has many psychologist-patient relationships
    User.hasMany(PsychologistPatient, { 
        foreignKey: 'psychologistId', 
        as: 'psychologistRelations' 
    });
    User.hasMany(PsychologistPatient, { 
        foreignKey: 'studentId', 
        as: 'studentRelations' 
    });

    // Notification associations
    Notification.belongsTo(User, { 
        foreignKey: 'userId', 
        as: 'user' 
    });

    // ActivityLog associations
    ActivityLog.belongsTo(User, { 
        foreignKey: 'userId', 
        as: 'user' 
    });

    // Chat associations
    User.hasMany(Chat, { 
        foreignKey: 'senderId', 
        as: 'sentMessages' 
    });
    User.hasMany(Chat, { 
        foreignKey: 'receiverId', 
        as: 'receivedMessages' 
    });
    Chat.belongsTo(User, { 
        foreignKey: 'senderId', 
        as: 'sender' 
    });
    Chat.belongsTo(User, { 
        foreignKey: 'receiverId', 
        as: 'receiver' 
    });

    // Appointment associations
    User.hasMany(Appointment, { 
        foreignKey: 'psychologistId', 
        as: 'psychologistAppointments' 
    });
    User.hasMany(Appointment, { 
        foreignKey: 'studentId', 
        as: 'studentAppointments' 
    });
    Appointment.belongsTo(User, { 
        foreignKey: 'psychologistId', 
        as: 'psychologist' 
    });
    Appointment.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });

    // Call System associations
    User.hasMany(CallRequest, { 
        foreignKey: 'studentId', 
        as: 'studentCalls' 
    });
    User.hasMany(CallRequest, { 
        foreignKey: 'psychologistId', 
        as: 'psychologistCalls' 
    });
    CallRequest.belongsTo(User, { 
        foreignKey: 'studentId', 
        as: 'student' 
    });
    CallRequest.belongsTo(User, { 
        foreignKey: 'psychologistId', 
        as: 'psychologist' 
    });
}

module.exports = { setupAssociations }; 