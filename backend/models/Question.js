const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Question = sequelize.define('Question', {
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
    type: {
        type: DataTypes.ENUM('scale', 'text', 'multiple_choice'),
        allowNull: false
    },
    questionText: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
    },
    isRequired: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // For scale questions
    scaleMin: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    scaleMax: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    scaleLabels: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'JSON object with scale values as keys and labels as values'
    },
    // For multiple choice questions
    options: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Array of choice options'
    },
    // Risk assessment
    riskWeight: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
        comment: 'Weight for calculating risk level (1-5)'
    },
    criticalThreshold: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Value above which triggers critical risk alert'
    }
}, {
    tableName: 'assessment_questions',
    timestamps: true,
    indexes: [
        {
            fields: ['assessmentId', 'order']
        }
    ]
});

module.exports = Question;
