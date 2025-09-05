const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Appointment = sequelize.define('Appointment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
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
    date: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    time: {
        type: DataTypes.TIME,
        allowNull: false
    },
    duration: {
        type: DataTypes.INTEGER,
        allowNull: false,
        comment: 'Duration in minutes'
    },
    type: {
        type: DataTypes.ENUM('initial', 'follow_up', 'assessment_review', 'crisis_intervention', 'therapy', 'other'),
        allowNull: false
    },
    location: {
        type: DataTypes.ENUM('video_call', 'in_person', 'phone_call'),
        allowNull: false
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'),
        defaultValue: 'scheduled'
    },
    meetingLink: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: 'Meeting link for video calls'
    }
}, {
    tableName: 'appointments',
    timestamps: true,
    indexes: [
        {
            fields: ['psychologistId']
        },
        {
            fields: ['studentId']
        },
        {
            fields: ['date']
        },
        {
            fields: ['status']
        }
    ]
});

module.exports = Appointment;



