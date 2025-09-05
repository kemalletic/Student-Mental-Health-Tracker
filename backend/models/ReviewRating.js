const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ReviewRating = sequelize.define('ReviewRating', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    answerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Answers',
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
    criticalityLevel: {
        type: DataTypes.ENUM('low', 'moderate', 'high', 'critical'),
        allowNull: false,
        defaultValue: 'low'
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    actionRequired: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    actionType: {
        type: DataTypes.ENUM('schedule_meeting', 'immediate_call', 'follow_up', 'none'),
        allowNull: true
    },
    actionNotes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    dateReviewed: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    timestamps: true
});

module.exports = ReviewRating; 