const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Assessment = sequelize.define('Assessment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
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
        type: DataTypes.ENUM('draft', 'active', 'completed', 'archived'),
        defaultValue: 'draft'
    },
    dueDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    completedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isUrgent: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    riskLevel: {
        type: DataTypes.ENUM('no_risk', 'low', 'moderate', 'high', 'critical'),
        defaultValue: 'low'
    }
}, {
    tableName: 'assessments',
    timestamps: true,
    indexes: [
        {
            fields: ['studentId', 'status']
        },
        {
            fields: ['psychologistId', 'status']
        }
    ]
});

module.exports = Assessment;
