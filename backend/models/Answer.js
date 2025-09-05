const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Answer = sequelize.define('Answer', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    questionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Questions',
            key: 'id'
        }
    },
    assessmentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Assessments',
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
    answerValue: {
        type: DataTypes.TEXT,
        allowNull: false,
        comment: 'For scale questions: numeric value, for text: text content'
    },
    scaleValue: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Numeric value for scale questions (1-5)'
    },
    textResponse: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Text response for open-ended questions'
    },
    answeredAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    isFlagged: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        comment: 'Flagged by psychologist for review'
    },
    flagReason: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Reason for flagging the answer'
    },
    riskScore: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: 'Calculated risk score for this answer'
    }
}, {
    tableName: 'assessment_answers',
    timestamps: true,
    indexes: [
        {
            fields: ['assessmentId', 'studentId']
        },
        {
            fields: ['questionId', 'studentId']
        }
    ]
});

module.exports = Answer;
