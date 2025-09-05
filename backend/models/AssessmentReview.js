const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AssessmentReview = sequelize.define('AssessmentReview', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    assessmentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Assessments',
            key: 'id'
        }
    },
    psychologistId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Users',
            key: 'id'
        }
    },
    studentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Users',
            key: 'id'
        }
    },
    overallRiskLevel: {
        type: DataTypes.ENUM('low', 'moderate', 'high', 'critical'),
        allowNull: false,
        defaultValue: 'low'
    },
    riskScore: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Calculated risk score (0-100)'
    },
    clinicalNotes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    actionRequired: {
        type: DataTypes.ENUM('none', 'schedule_meeting', 'immediate_call', 'emergency_contact', 'referral'),
        defaultValue: 'none'
    },
    actionDeadline: {
        type: DataTypes.DATE,
        allowNull: true
    },
    actionCompleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    actionNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Notes about actions taken'
    },
    followUpDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isUrgent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    reviewedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'assessment_reviews',
    timestamps: true,
    indexes: [
        {
            fields: ['assessmentId']
        },
        {
            fields: ['psychologistId', 'isUrgent']
        },
        {
            fields: ['studentId', 'overallRiskLevel']
        }
    ]
});

module.exports = AssessmentReview;

