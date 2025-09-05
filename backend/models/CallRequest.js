const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CallRequest = sequelize.define('CallRequest', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    callId: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
    },
    studentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Users',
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
    status: {
        type: DataTypes.ENUM('pending', 'accepted', 'declined', 'completed', 'missed'),
        defaultValue: 'pending'
    },
    meetingLink: {
        type: DataTypes.STRING,
        allowNull: true
    },
    meetingId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    startedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    endedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    duration: {
        type: DataTypes.INTEGER, // in minutes
        allowNull: true
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'call_requests',
    timestamps: true
});

module.exports = CallRequest; 