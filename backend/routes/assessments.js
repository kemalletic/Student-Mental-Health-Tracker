const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Assessment = require('../models/Assessment');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const AssessmentReview = require('../models/AssessmentReview');
const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');
const Notification = require('../models/Notification');
const Appointment = require('../models/Appointment');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    try {
        // Try to decode as base64 first (for frontend tokens)
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        const user = JSON.parse(decoded);
        req.user = user;
        next();
    } catch (base64Error) {
        // If base64 decoding fails, try JWT verification
        jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
            if (err) {
                return res.status(403).json({ error: 'Invalid or expired token' });
            }
            req.user = user;
            next();
        });
    }
};

// Middleware to check if user is a psychologist
const requirePsychologist = (req, res, next) => {
    if (req.user.role !== 'psychologist') {
        return res.status(403).json({ error: 'Psychologist access required' });
    }
    next();
};

// Middleware to check if user is a student
const requireStudent = (req, res, next) => {
    if (req.user.role !== 'student') {
        return res.status(403).json({ error: 'Student access required' });
    }
    next();
};

// ===== PSYCHOLOGIST ROUTES =====

// Get psychologist dashboard statistics
router.get('/psychologist/dashboard-stats', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        // Ensure associations are set up
        const { setupAssociations } = require('../config/associations');
        setupAssociations();
        
        const psychologistId = req.user.id;
        const { Op } = require('sequelize');
        
        // Get total patients
        const totalPatients = await PsychologistPatient.count({
            where: { psychologistId }
        });

        // Get upcoming appointments (next 7 days)
        const today = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(today.getDate() + 7);
        
        const upcomingAppointments = await Appointment.count({
            where: { 
                psychologistId,
                date: { [Op.gte]: today, [Op.lte]: nextWeek },
                status: { [Op.in]: ['scheduled', 'confirmed'] }
            }
        });

        // Get pending assessments (completed but not reviewed)
        const completedAssessments = await Assessment.findAll({
            where: { 
                psychologistId,
                status: 'completed'
            },
            include: [{
                model: AssessmentReview,
                as: 'review',
                required: false
            }]
        });
        
        const pendingAssessments = completedAssessments.filter(assessment => !assessment.review).length;

        // Get completed reviews
        const completedReviews = await AssessmentReview.count({
            where: { psychologistId }
        });

        // Get recent patients (last 5)
        const recentPatients = await PsychologistPatient.findAll({
            where: { psychologistId },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email', 'lastLogin']
            }],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // Get upcoming appointments details
        const upcomingAppointmentsList = await Appointment.findAll({
            where: { 
                psychologistId,
                date: { [Op.gte]: today },
                status: { [Op.in]: ['scheduled', 'confirmed'] }
            },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName']
            }],
            order: [['date', 'ASC'], ['time', 'ASC']],
            limit: 5
        });

        // Get assessments to review (completed but not reviewed)
        const assessmentsToReview = completedAssessments
            .filter(assessment => !assessment.review)
            .slice(0, 5)
            .map(assessment => ({
                id: assessment.id,
                title: assessment.title,
                completedAt: assessment.completedAt,
                student: {
                    id: assessment.studentId,
                    firstName: 'Student', // We'll need to fetch this separately
                    lastName: 'Name'
                }
            }));

        // Calculate patient care score
        const patientCareScore = calculatePatientCareScore({
            totalPatients,
            completedReviews,
            pendingAssessments,
            upcomingAppointments
        });

        // Get risk level distribution
        const riskDistribution = await getRiskDistribution(psychologistId);

        // Debug: Log upcoming appointments data
        console.log('Upcoming appointments from API:', upcomingAppointmentsList.map(apt => ({
            id: apt.id,
            date: apt.date,
            time: apt.time,
            status: apt.status,
            student: apt.student ? {
                id: apt.student.id,
                firstName: apt.student.firstName,
                lastName: apt.student.lastName
            } : null
        })));

        res.json({
            success: true,
            stats: {
                totalPatients,
                upcomingAppointments,
                pendingAssessments,
                completedReviews
            },
            patientCareScore,
            recentPatients: recentPatients.map(p => ({
                id: p.student.id,
                firstName: p.student.firstName,
                lastName: p.student.lastName,
                email: p.student.email,
                lastSessionDate: p.student.lastLogin, // Use lastLogin as last session for now
                status: 'active' // Default status
            })),
            upcomingAppointmentsList,
            assessmentsToReview,
            riskDistribution
        });

    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch dashboard statistics',
            details: error.message
        });
    }
});

// Helper function to calculate patient care score
function calculatePatientCareScore(data) {
    const { totalPatients, completedReviews, pendingAssessments, upcomingAppointments } = data;
    
    if (totalPatients === 0) {
        return {
            score: 0,
            trend: 'stable',
            description: 'No patients assigned yet'
        };
    }

    // Calculate score based on various factors
    let score = 0;
    
    // Base score from patient count (max 40 points)
    score += Math.min(totalPatients * 4, 40);
    
    // Bonus for completed reviews (max 30 points)
    const reviewRatio = totalPatients > 0 ? completedReviews / totalPatients : 0;
    score += Math.min(reviewRatio * 30, 30);
    
    // Bonus for upcoming appointments (max 20 points)
    const appointmentRatio = totalPatients > 0 ? upcomingAppointments / totalPatients : 0;
    score += Math.min(appointmentRatio * 20, 20);
    
    // Penalty for pending assessments (max -10 points)
    const pendingRatio = totalPatients > 0 ? pendingAssessments / totalPatients : 0;
    score -= Math.min(pendingRatio * 10, 10);
    
    // Ensure score is between 0 and 100
    score = Math.max(0, Math.min(100, Math.round(score)));
    
    // Determine trend and description
    let trend = 'stable';
    let description = 'Good patient care management';
    
    if (score >= 80) {
        trend = 'improving';
        description = 'Excellent patient care management';
    } else if (score >= 60) {
        trend = 'stable';
        description = 'Good patient care management';
    } else if (score >= 40) {
        trend = 'declining';
        description = 'Needs attention to patient care';
    } else {
        trend = 'declining';
        description = 'Requires immediate attention';
    }
    
    return {
        score,
        trend,
        description
    };
}

// Helper function to get risk level distribution
async function getRiskDistribution(psychologistId) {
    // Ensure associations are set up
    const { setupAssociations } = require('../config/associations');
    setupAssociations();
    
    const completedAssessments = await Assessment.findAll({
        where: { 
            psychologistId,
            status: 'completed'
        },
        include: [{
            model: AssessmentReview,
            as: 'review',
            required: false
        }]
    });

    const distribution = {
        no_risk: 0,
        low: 0,
        moderate: 0,
        high: 0,
        critical: 0
    };

    completedAssessments.forEach(assessment => {
        const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
        if (distribution.hasOwnProperty(riskLevel)) {
            distribution[riskLevel]++;
        }
    });

    return distribution;
}

// Get all patients for a psychologist
router.get('/patients', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const patients = await PsychologistPatient.findAll({
            where: { psychologistId: req.user.id },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email', 'studentId', 'institution']
            }]
        });
        
        res.json(patients.map(p => p.student));
    } catch (error) {
        console.error('Error fetching patients:', error);
        res.status(500).json({ error: 'Failed to fetch patients' });
    }
});

// Get patients with risk assessment based on last 3 reviewed assessments
router.get('/patients-with-risk', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const psychologistId = req.user.id;
        
        // Get all patients for this psychologist
        const patients = await PsychologistPatient.findAll({
            where: { psychologistId },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email', 'studentId', 'institution']
            }]
        });

        // For each patient, get their last 3 reviewed assessments
        const patientsWithRisk = await Promise.all(patients.map(async (patient) => {
            const studentId = patient.student.id;
            
            // Get last 3 completed assessments that have been reviewed
            const lastAssessments = await Assessment.findAll({
                where: { 
                    studentId,
                    status: 'completed'
                },
                include: [{
                    model: AssessmentReview,
                    as: 'review',
                    where: { psychologistId }, // Only reviews by this psychologist
                    required: true, // Only assessments that have been reviewed
                    attributes: ['overallRiskLevel', 'riskScore', 'reviewedAt', 'isUrgent']
                }],
                order: [['completedAt', 'DESC']],
                limit: 3
            });

            // Calculate risk level based on last 3 assessments
            const calculatedRisk = calculatePatientRiskLevel(lastAssessments);
            
            return {
                ...patient.student.dataValues,
                latestRiskLevel: calculatedRisk.riskLevel,
                riskScore: calculatedRisk.riskScore,
                riskTrend: calculatedRisk.trend,
                lastAssessmentDate: lastAssessments.length > 0 ? lastAssessments[0].completedAt : null,
                assessmentCount: lastAssessments.length,
                isUrgent: calculatedRisk.isUrgent,
                riskDetails: calculatedRisk.details
            };
        }));

        res.json({
            success: true,
            patients: patientsWithRisk
        });
    } catch (error) {
        console.error('Error fetching patients with risk assessment:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch patients with risk assessment',
            details: error.message
        });
    }
});

// Calculate patient risk level based on last 3 assessments
function calculatePatientRiskLevel(assessments) {
    if (assessments.length === 0) {
        return {
            riskLevel: 'unknown',
            riskScore: 0,
            trend: 'stable',
            isUrgent: false,
            details: 'No reviewed assessments available'
        };
    }

    // Risk level weights (higher number = higher risk)
    const riskWeights = {
        'no_risk': 0,
        'low': 1,
        'moderate': 2,
        'high': 3,
        'critical': 4
    };

    // Calculate weighted average risk
    let totalWeight = 0;
    let weightedSum = 0;
    let urgentCount = 0;
    let riskLevels = [];

    assessments.forEach((assessment, index) => {
        const riskLevel = assessment.review.overallRiskLevel || 'low';
        const weight = assessments.length - index; // More recent assessments have higher weight
        const riskWeight = riskWeights[riskLevel] || 1;
        
        totalWeight += weight;
        weightedSum += riskWeight * weight;
        riskLevels.push(riskLevel);
        
        if (assessment.review.isUrgent) {
            urgentCount++;
        }
    });

    const averageRiskWeight = totalWeight > 0 ? weightedSum / totalWeight : 1;
    
    // Determine risk level based on weighted average
    let calculatedRiskLevel = 'low';
    if (averageRiskWeight >= 3.5) {
        calculatedRiskLevel = 'critical';
    } else if (averageRiskWeight >= 2.5) {
        calculatedRiskLevel = 'high';
    } else if (averageRiskWeight >= 1.5) {
        calculatedRiskLevel = 'moderate';
    } else if (averageRiskWeight >= 0.5) {
        calculatedRiskLevel = 'low';
    } else {
        calculatedRiskLevel = 'no_risk';
    }

    // Calculate trend
    let trend = 'stable';
    if (assessments.length >= 2) {
        const recent = riskWeights[riskLevels[0]] || 1;
        const previous = riskWeights[riskLevels[1]] || 1;
        
        if (recent > previous) {
            trend = 'increasing';
        } else if (recent < previous) {
            trend = 'decreasing';
        }
    }

    // Calculate risk score (0-100, higher = more risk)
    const riskScore = Math.round(averageRiskWeight * 25); // Scale to 0-100

    return {
        riskLevel: calculatedRiskLevel,
        riskScore: Math.min(riskScore, 100),
        trend: trend,
        isUrgent: urgentCount > 0,
        details: `Based on ${assessments.length} recent assessment${assessments.length > 1 ? 's' : ''}`
    };
}

// Create a new assessment
router.post('/create', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { studentId, title, description, dueDate, questions, isUrgent } = req.body;

        // Verify the student is assigned to this psychologist
        const patientRelationship = await PsychologistPatient.findOne({
            where: { 
                psychologistId: req.user.id, 
                studentId: studentId 
            }
        });

        if (!patientRelationship) {
            return res.status(403).json({ error: 'Student not assigned to you' });
        }

        // Create assessment
        const assessment = await Assessment.create({
            studentId,
            psychologistId: req.user.id,
            title,
            description,
            dueDate,
            isUrgent,
            status: 'active'
        });

        // Create questions
        if (questions && questions.length > 0) {
            const questionPromises = questions.map((q, index) => {
                return Question.create({
                    assessmentId: assessment.id,
                    type: q.type,
                    questionText: q.questionText,
                    order: index + 1,
                    isRequired: q.isRequired !== false,
                    scaleLabels: q.scaleLabels,
                    options: q.options,
                });
            });

            await Promise.all(questionPromises);
        }

        // Create notification for student
        await Notification.create({
            userId: studentId,
            type: 'assessment_assigned',
            title: 'New Assessment Assigned',
            message: `You have a new assessment: ${title}`,
            isRead: false
        });

        res.status(201).json({ 
            message: 'Assessment created successfully',
            assessmentId: assessment.id 
        });
    } catch (error) {
        console.error('Error creating assessment:', error);
        res.status(500).json({ error: 'Failed to create assessment' });
    }
});

// Get all assessments created by a psychologist
router.get('/created', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const assessments = await Assessment.findAll({
            where: { psychologistId: req.user.id },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }, {
                model: Question,
                as: 'questions',
                attributes: ['id', 'type', 'questionText', 'order']
            }],
            order: [['createdAt', 'DESC']]
        });

        res.json(assessments);
    } catch (error) {
        console.error('Error fetching assessments:', error);
        res.status(500).json({ error: 'Failed to fetch assessments' });
    }
});

// Get unreviewed assessments for psychologist
router.get('/unreviewed', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const psychologistId = req.user.id;
        
        // Get all completed assessments that don't have reviews
        const assessments = await Assessment.findAll({
            where: { 
                psychologistId: psychologistId,
                status: 'completed'
            },
            include: [
                {
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                },
                {
                    model: Question,
                    as: 'questions',
                    attributes: ['id', 'type', 'questionText', 'order', 'options', 'scaleLabels']
                },
                {
                    model: Answer,
                    as: 'answers',
                    attributes: ['id', 'questionId', 'answerValue']
                },
                {
                    model: AssessmentReview,
                    as: 'review',
                    required: false
                }
            ],
            order: [['completedAt', 'DESC']]
        });
        
        // Filter out assessments that already have reviews
        const unreviewedAssessments = assessments.filter(assessment => !assessment.review);
        
        res.json(unreviewedAssessments);
    } catch (error) {
        console.error('Error fetching unreviewed assessments:', error);
        res.status(500).json({ error: 'Failed to fetch unreviewed assessments' });
    }
});

// Get assessment details with questions
router.get('/:assessmentId', authenticateToken, async (req, res) => {
    try {
        const { assessmentId } = req.params;
        
        const assessment = await Assessment.findByPk(assessmentId, {
            include: [{
                model: Question,
                as: 'questions',
                order: [['order', 'ASC']]
            }, {
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }, {
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }]
        });

        if (!assessment) {
            return res.status(404).json({ error: 'Assessment not found' });
        }

        // Check if user has access to this assessment
        if (req.user.role === 'student' && assessment.studentId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }
        if (req.user.role === 'psychologist' && assessment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        res.json(assessment);
    } catch (error) {
        console.error('Error fetching assessment:', error);
        res.status(500).json({ error: 'Failed to fetch assessment' });
    }
});

// Get assessment answers for review
router.get('/:assessmentId/answers', authenticateToken, async (req, res) => {
    try {
        const { assessmentId } = req.params;
        
        const assessment = await Assessment.findByPk(assessmentId);
        if (!assessment) {
            return res.status(404).json({ error: 'Assessment not found' });
        }

        // Check if user has access to this assessment
        if (req.user.role === 'student' && assessment.studentId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }
        if (req.user.role === 'psychologist' && assessment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const answers = await Answer.findAll({
            where: { assessmentId },
            include: [{
                model: Question,
                as: 'question'
            }],
            order: [['questionId', 'ASC']]
        });

        res.json(answers);
    } catch (error) {
        console.error('Error fetching assessment answers:', error);
        res.status(500).json({ error: 'Failed to fetch assessment answers' });
    }
});

// Review and rate a completed assessment
router.post('/:assessmentId/review', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { assessmentId } = req.params;
        const { overallRiskLevel, riskScore, clinicalNotes, actionRequired, actionDeadline, followUpDate, isUrgent } = req.body;

        const assessment = await Assessment.findByPk(assessmentId);
        if (!assessment) {
            return res.status(404).json({ error: 'Assessment not found' });
        }

        if (assessment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        if (assessment.status !== 'completed') {
            return res.status(400).json({ error: 'Assessment must be completed before review' });
        }

        // Removed automatic risk calculation - psychologist determines risk level manually

        // Create or update review
        const [review, created] = await AssessmentReview.findOrCreate({
            where: { assessmentId },
            defaults: {
                psychologistId: req.user.id,
                studentId: assessment.studentId,
                overallRiskLevel,
                riskScore: riskScore || 0,
                clinicalNotes,
                actionRequired,
                actionDeadline,
                followUpDate,
                isUrgent
            }
        });

        if (!created) {
            await review.update({
                overallRiskLevel,
                riskScore: riskScore || 0,
                clinicalNotes,
                actionRequired,
                actionDeadline,
                followUpDate,
                isUrgent
            });
        }

        // Update assessment risk level
        await assessment.update({ riskLevel: overallRiskLevel });

        // Removed automatic urgent notification - psychologist manages notifications manually

        res.json({ 
            message: 'Assessment reviewed successfully',
            review,
            riskScore: review.riskScore
        });
    } catch (error) {
        console.error('Error reviewing assessment:', error);
        res.status(500).json({ error: 'Failed to review assessment' });
    }
});

// ===== STUDENT ROUTES =====

// Get pending assessments for a student
router.get('/student/pending', authenticateToken, requireStudent, async (req, res) => {
    try {
        const assessments = await Assessment.findAll({
            where: { 
                studentId: req.user.id,
                status: 'active'
            },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: Question,
                as: 'questions',
                attributes: ['id', 'type', 'questionText', 'order']
            }],
            order: [['dueDate', 'ASC'], ['createdAt', 'DESC']]
        });

        res.json(assessments);
    } catch (error) {
        console.error('Error fetching pending assessments:', error);
        res.status(500).json({ error: 'Failed to fetch assessments' });
    }
});

// Submit answers for an assessment
router.post('/:assessmentId/submit', authenticateToken, requireStudent, async (req, res) => {
    try {
        const { assessmentId } = req.params;
        const { answers } = req.body;

        const assessment = await Assessment.findByPk(assessmentId);
        if (!assessment) {
            return res.status(404).json({ error: 'Assessment not found' });
        }

        if (assessment.studentId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        if (assessment.status !== 'active') {
            return res.status(400).json({ error: 'Assessment is not active' });
        }

        // Get questions to validate answers
        const questions = await Question.findAll({
            where: { assessmentId },
            order: [['order', 'ASC']]
        });

        if (questions.length === 0) {
            return res.status(400).json({ error: 'Assessment has no questions' });
        }

        // Validate that all required questions are answered
        const requiredQuestions = questions.filter(q => q.isRequired);
        const answeredQuestionIds = answers.map(a => a.questionId);
        
        for (const question of requiredQuestions) {
            if (!answeredQuestionIds.includes(question.id)) {
                return res.status(400).json({ 
                    error: `Required question not answered: ${question.questionText}` 
                });
            }
        }

        // Save answers
        const answerPromises = answers.map(answer => {
            const question = questions.find(q => q.id === answer.questionId);
            if (!question) return null;

            let answerData = {
                questionId: answer.questionId,
                assessmentId,
                studentId: req.user.id,
                answerValue: answer.answerValue
            };

            if (question.type === 'scale') {
                answerData.scaleValue = parseInt(answer.answerValue);
            } else if (question.type === 'text') {
                answerData.textResponse = answer.answerValue;
            }

            return Answer.create(answerData);
        });

        await Promise.all(answerPromises.filter(Boolean));

        // Calculate risk score and detect high-risk responses
        // Removed automatic risk calculation variables

        // Get the saved answers with questions for risk calculation
        const savedAnswers = await Answer.findAll({
            where: { 
                assessmentId,
                studentId: req.user.id 
            },
            include: [{
                model: Question,
                as: 'question'
            }]
        });

        // Remove automatic risk assessment - let psychologist review manually
        await assessment.update({ 
            status: 'completed',
            completedAt: new Date(),
            riskLevel: 'low' // Set to low as default, will be updated by psychologist during review
        });

        // Create notification for psychologist
        const completionNotification = await Notification.create({
            userId: assessment.psychologistId,
            type: 'assessment_completed',
            title: 'Assessment Completed',
            message: `Student ${req.user.firstName} ${req.user.lastName} completed assessment: ${assessment.title}`,
            data: {
                assessmentId: assessment.id,
                studentId: req.user.id,
                studentName: `${req.user.firstName} ${req.user.lastName}`,
                riskLevel: 'low',
                riskScore: 0,
                hasHighRisk: false
            },
            isRead: false
        });

        // Send real-time notification via WebSocket
        const io = req.app.get('io');
        if (io) {
            io.to(`user_${assessment.psychologistId}`).emit('notification', {
                type: 'assessment_completed',
                title: 'Assessment Completed',
                message: `Student ${req.user.firstName} ${req.user.lastName} completed assessment: ${assessment.title}`,
                data: {
                    assessmentId: assessment.id,
                    studentId: req.user.id,
                    studentName: `${req.user.firstName} ${req.user.lastName}`,
                    riskLevel: 'low',
                    riskScore: 0,
                    hasHighRisk: false
                },
                isRead: false,
                createdAt: new Date()
            });
            
            console.log(`📝 Assessment completion notification sent to psychologist ${assessment.psychologistId} via WebSocket`);
        }

        // Removed automatic high-risk detection - psychologist will review manually

        res.json({ message: 'Assessment submitted successfully' });
    } catch (error) {
        console.error('Error submitting assessment:', error);
        res.status(500).json({ error: 'Failed to submit assessment' });
    }
});

// Get assessment history for a student
router.get('/student/history', authenticateToken, requireStudent, async (req, res) => {
    try {
        const assessments = await Assessment.findAll({
            where: { studentId: req.user.id },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: AssessmentReview,
                as: 'review',
                attributes: ['overallRiskLevel', 'clinicalNotes', 'actionRequired', 'reviewedAt']
            }],
            order: [['completedAt', 'DESC']]
        });

        res.json(assessments);
    } catch (error) {
        console.error('Error fetching assessment history:', error);
        res.status(500).json({ error: 'Failed to fetch assessment history' });
    }
});

// Get enhanced progress data with assessment reviews and analytics
router.get('/student/progress', authenticateToken, requireStudent, async (req, res) => {
    try {
        // Associations should already be loaded in server.js
        // No need to call setupAssociations() again as it causes duplicate association errors
        
        const assessments = await Assessment.findAll({
            where: { 
                studentId: req.user.id,
                status: 'completed' // Only completed assessments for progress
            },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName']
            }, {
                model: Answer,
                as: 'answers',
                include: [{
                    model: Question,
                    as: 'question',
                    attributes: ['id', 'type', 'questionText']
                }]
            }, {
                model: AssessmentReview,
                as: 'review',
                attributes: ['id', 'overallRiskLevel', 'riskScore', 'clinicalNotes', 'actionRequired', 'actionDeadline', 'actionNotes', 'followUpDate', 'isUrgent', 'reviewedAt', 'actionCompleted']
            }],
            order: [['completedAt', 'ASC']] // Chronological order for progress tracking
        });

        // Calculate analytics
        const analytics = calculateProgressAnalytics(assessments);
        
        // Get recent trends (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        
        const recentAssessments = assessments.filter(a => 
            new Date(a.completedAt) >= sixMonthsAgo
        );

        res.json({
            success: true,
            assessments: assessments,
            analytics: analytics,
            recentTrends: {
                assessments: recentAssessments,
                timeRange: '6 months',
                totalCount: recentAssessments.length
            }
        });
    } catch (error) {
        console.error('Error fetching progress data:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch progress data' 
        });
    }
});

// Calculate comprehensive progress analytics
function calculateProgressAnalytics(assessments) {
    if (assessments.length === 0) {
        return {
            overallScore: 0,
            trend: 'stable',
            riskLevel: 'low',
            improvementRate: 0,
            totalAssessments: 0,
            reviewedAssessments: 0,
            urgentActions: 0,
            completedActions: 0,
            averageScore: 0,
            scoreHistory: [],
            riskDistribution: { low: 0, moderate: 0, high: 0, critical: 0 },
            psychologistInsights: [],
            recommendations: []
        };
    }

    // Calculate scores for each assessment
    const assessmentScores = assessments.map(assessment => {
        const score = calculateAssessmentScore(assessment);
        // Use professor's risk assessment for risk level (matching calculateAssessmentScore logic)
        const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
        return {
            id: assessment.id,
            title: assessment.title,
            completedAt: assessment.completedAt,
            score: score,
            riskLevel: riskLevel,
            hasReview: !!assessment.review,
            review: assessment.review
        };
    });

    // Sort by completion date
    assessmentScores.sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));

    // Calculate overall metrics
    const totalAssessments = assessments.length;
    const reviewedAssessments = assessments.filter(a => a.review).length;
    const urgentActions = assessments.filter(a => a.review && a.review.isUrgent).length;
    const completedActions = assessments.filter(a => a.review && a.review.actionCompleted).length;
    
    // Calculate average score
    const averageScore = Math.round(
        assessmentScores.reduce((sum, a) => sum + a.score, 0) / totalAssessments
    );

    // Calculate trend
    let trend = 'stable';
    if (assessmentScores.length >= 2) {
        const recent = assessmentScores.slice(-3); // Last 3 assessments
        const older = assessmentScores.slice(0, -3); // Earlier assessments
        
        if (recent.length > 0 && older.length > 0) {
            const recentAvg = recent.reduce((sum, a) => sum + a.score, 0) / recent.length;
            const olderAvg = older.reduce((sum, a) => sum + a.score, 0) / older.length;
            
            if (recentAvg > olderAvg + 10) {
                trend = 'improving';
            } else if (recentAvg < olderAvg - 10) {
                trend = 'declining';
            }
        }
    }

    // Calculate improvement rate
    let improvementRate = 0;
    if (assessmentScores.length >= 2) {
        const firstScore = assessmentScores[0].score;
        const lastScore = assessmentScores[assessmentScores.length - 1].score;
        improvementRate = Math.round(((lastScore - firstScore) / firstScore) * 100);
    }

    // Risk level distribution - count only assessments reviewed by psychologists
    const reviewedAssessmentScores = assessmentScores.filter(a => a.hasReview);
    const riskDistribution = {
        no_risk: reviewedAssessmentScores.filter(a => a.riskLevel === 'no_risk').length,
        low: reviewedAssessmentScores.filter(a => a.riskLevel === 'low').length,
        moderate: reviewedAssessmentScores.filter(a => a.riskLevel === 'moderate').length,
        high: reviewedAssessmentScores.filter(a => a.riskLevel === 'high').length,
        critical: reviewedAssessmentScores.filter(a => a.riskLevel === 'critical').length,
        pending: assessmentScores.filter(a => !a.hasReview).length
    };

    // Overall risk level (most recent assessment)
    const currentRiskLevel = assessmentScores[assessmentScores.length - 1]?.riskLevel || 'low';

    // Psychologist insights from reviews
    const psychologistInsights = assessments
        .filter(a => a.review && a.review.clinicalNotes)
        .map(a => ({
            assessmentId: a.id,
            assessmentTitle: a.title,
            notes: a.review.clinicalNotes,
            riskLevel: a.review.overallRiskLevel,
            reviewedAt: a.review.reviewedAt,
            actionRequired: a.review.actionRequired
        }))
        .slice(-5); // Last 5 insights

    // Generate recommendations based on data
    const recommendations = generateRecommendations(assessmentScores, riskDistribution, trend, urgentActions);

    // Calculate overall score based on average of last 3 assessments
    let overallScore = 0;
    if (assessmentScores.length > 0) {
        const lastThreeAssessments = assessmentScores.slice(-3);
        const lastThreeScores = lastThreeAssessments.map(a => a.score);
        overallScore = Math.round(
            lastThreeScores.reduce((sum, score) => sum + score, 0) / lastThreeScores.length
        );
    }

    return {
        overallScore: overallScore,
        trend: trend,
        riskLevel: currentRiskLevel,
        improvementRate: improvementRate,
        totalAssessments: totalAssessments,
        reviewedAssessments: reviewedAssessments,
        urgentActions: urgentActions,
        completedActions: completedActions,
        averageScore: averageScore,
        scoreHistory: assessmentScores.map(a => ({
            date: a.completedAt,
            score: a.score,
            assessmentTitle: a.title
        })),
        riskDistribution: riskDistribution,
        psychologistInsights: psychologistInsights,
        recommendations: recommendations
    };
}

// Calculate assessment score based on professor's risk assessment
function calculateAssessmentScore(assessment) {
    // Use professor's risk assessment for scoring (matching frontend logic)
    const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
    
    // Convert risk level to a score (higher is better)
    const riskLevelScores = {
        'no_risk': 100,   // Excellent mental health
        'low': 85,        // Good mental health
        'moderate': 65,   // Some concerns
        'high': 40,       // Significant concerns  
        'critical': 20    // Serious concerns
    };
    
    return riskLevelScores[riskLevel] || 50;
}

// Generate personalized recommendations
function generateRecommendations(assessmentScores, riskDistribution, trend, urgentActions) {
    const recommendations = [];

    // Trend-based recommendations
    if (trend === 'improving') {
        recommendations.push({
            type: 'positive',
            title: 'Great Progress!',
            message: 'Your mental health scores are improving. Keep up the good work!',
            priority: 'low'
        });
    } else if (trend === 'declining') {
        recommendations.push({
            type: 'warning',
            title: 'Consider Support',
            message: 'Your scores have been declining. Consider reaching out to your psychologist.',
            priority: 'high'
        });
    }

    // Risk-based recommendations
    if (riskDistribution.critical > 0) {
        recommendations.push({
            type: 'urgent',
            title: 'Immediate Attention Needed',
            message: 'You have critical risk assessments. Please contact your psychologist immediately.',
            priority: 'urgent'
        });
    } else if (riskDistribution.high > riskDistribution.low) {
        recommendations.push({
            type: 'warning',
            title: 'Monitor Closely',
            message: 'You have several high-risk assessments. Regular check-ins with your psychologist are recommended.',
            priority: 'high'
        });
    }

    // Action-based recommendations
    if (urgentActions > 0) {
        recommendations.push({
            type: 'action',
            title: 'Urgent Actions Pending',
            message: `You have ${urgentActions} urgent action(s) that need attention.`,
            priority: 'high'
        });
    }

    // General recommendations
    if (assessmentScores.length < 3) {
        recommendations.push({
            type: 'info',
            title: 'More Data Needed',
            message: 'Complete more assessments to get better insights into your progress.',
            priority: 'medium'
        });
    }

    return recommendations;
}


// Get assessments for a specific student (for psychologist viewing)
router.get('/student/:studentId', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { studentId } = req.params;
        
        // Verify the student is assigned to this psychologist
        const patientRelationship = await PsychologistPatient.findOne({
            where: { 
                psychologistId: req.user.id, 
                studentId: studentId 
            }
        });

        if (!patientRelationship) {
            return res.status(403).json({ error: 'Student not assigned to you' });
        }

        const assessments = await Assessment.findAll({
            where: { studentId: studentId },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['firstName', 'lastName']
            }],
            order: [['createdAt', 'DESC']]
        });
        
        res.json(assessments);
    } catch (error) {
        console.error('Error fetching student assessments:', error);
        res.status(500).json({ error: 'Failed to fetch student assessments' });
    }
});

// Submit assessment review
router.post('/review', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { assessmentId, rating, comments, recommendations } = req.body;
        
        // Verify the assessment belongs to this psychologist
        const assessment = await Assessment.findOne({
            where: { 
                id: assessmentId,
                psychologistId: req.user.id,
                status: 'completed'
            }
        });
        
        if (!assessment) {
            return res.status(404).json({ error: 'Assessment not found or not completed' });
        }
        
        // Check if review already exists
        const existingReview = await AssessmentReview.findOne({
            where: { assessmentId: assessmentId }
        });
        
        if (existingReview) {
            return res.status(400).json({ error: 'Review already exists for this assessment' });
        }
        
        // Create review
        const review = await AssessmentReview.create({
            assessmentId: assessmentId,
            psychologistId: req.user.id,
            rating: rating,
            comments: comments,
            recommendations: recommendations,
            reviewedAt: new Date()
        });
        
        // Update assessment status to reviewed
        await assessment.update({ status: 'reviewed' });
        
        // Create notification for student
        await Notification.create({
            userId: assessment.studentId,
            type: 'assessment_reviewed',
            title: 'Assessment Reviewed',
            message: `Your assessment "${assessment.title}" has been reviewed by your psychologist`,
            isRead: false
        });
        
        res.json({ 
            success: true, 
            message: 'Review submitted successfully',
            reviewId: review.id 
        });
        
    } catch (error) {
        console.error('Error submitting review:', error);
        res.status(500).json({ error: 'Failed to submit review' });
    }
});

// ===== UTILITY FUNCTIONS =====

// Removed calculateRiskScore function - risk assessment is now manual

module.exports = router;