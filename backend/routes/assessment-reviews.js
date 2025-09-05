const express = require('express');
const router = express.Router();
const AssessmentReview = require('../models/AssessmentReview');
const Assessment = require('../models/Assessment');
const User = require('../models/User');
const Answer = require('../models/Answer');
const Question = require('../models/Question');
// Associations are already set up in server.js

// Middleware to authenticate token (handles both JWT and base64)
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    try {
        // Try to decode as base64 first (for frontend compatibility)
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        const user = JSON.parse(decoded);
        
        if (user && user.id && user.role) {
            req.user = user;
            return next();
        }
    } catch (base64Error) {
        // If base64 fails, try JWT (for API compatibility)
        try {
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            req.user = decoded;
            return next();
        } catch (jwtError) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
    }

    return res.status(403).json({ error: 'Invalid or expired token' });
};

// Middleware to require psychologist role
const requirePsychologist = (req, res, next) => {
    if (req.user.role !== 'psychologist') {
        return res.status(403).json({ error: 'Psychologist access required' });
    }
    next();
};

// Get assessment review by assessment ID
router.get('/assessment/:assessmentId', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { assessmentId } = req.params;

        // First, get the assessment with all its data
        const assessment = await Assessment.findOne({
            where: { id: assessmentId },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }, {
                model: Answer,
                as: 'answers',
                include: [{
                    model: Question,
                    as: 'question',
                    attributes: ['id', 'questionText', 'type', 'scaleMin', 'scaleMax']
                }]
            }]
        });

        if (!assessment) {
            return res.status(404).json({
                success: false,
                error: 'Assessment not found'
            });
        }

        // Check if psychologist is assigned to this student
        const PsychologistPatient = require('../models/PsychologistPatient');
        const assignment = await PsychologistPatient.findOne({
            where: {
                psychologistId: req.user.id,
                studentId: assessment.studentId
            }
        });

        if (!assignment) {
            return res.status(403).json({
                success: false,
                error: 'You are not assigned to this student'
            });
        }

        // Try to find existing review
        const review = await AssessmentReview.findOne({
            where: { assessmentId }
        });

        res.json({
            success: true,
            assessment: assessment,
            review: review || null
        });

    } catch (error) {
        console.error('Error fetching assessment review:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch assessment review'
        });
    }
});

// Create or update assessment review
router.post('/assessment/:assessmentId', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { assessmentId } = req.params;
        const {
            overallRiskLevel,
            riskScore,
            clinicalNotes,
            actionRequired,
            actionDeadline,
            actionNotes,
            followUpDate,
            isUrgent
        } = req.body;

        // Verify the assessment exists and belongs to a student assigned to this psychologist
        const assessment = await Assessment.findOne({
            where: { id: assessmentId },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName']
            }]
        });

        if (!assessment) {
            return res.status(404).json({
                success: false,
                error: 'Assessment not found'
            });
        }

        // Check if psychologist is assigned to this student
        const PsychologistPatient = require('../models/PsychologistPatient');
        const assignment = await PsychologistPatient.findOne({
            where: {
                psychologistId: req.user.id,
                studentId: assessment.studentId
            }
        });

        if (!assignment) {
            return res.status(403).json({
                success: false,
                error: 'You are not assigned to this student'
            });
        }

        // Check if review already exists
        const existingReview = await AssessmentReview.findOne({
            where: { assessmentId }
        });

        let review;
        if (existingReview) {
            // Update existing review
            await existingReview.update({
                overallRiskLevel,
                riskScore,
                clinicalNotes,
                actionRequired,
                actionDeadline: actionDeadline ? new Date(actionDeadline) : null,
                actionNotes,
                followUpDate: followUpDate ? new Date(followUpDate) : null,
                isUrgent: isUrgent || false,
                reviewedAt: new Date()
            });
            review = existingReview;
        } else {
            // Create new review
            review = await AssessmentReview.create({
                assessmentId,
                psychologistId: req.user.id,
                studentId: assessment.studentId,
                overallRiskLevel,
                riskScore,
                clinicalNotes,
                actionRequired,
                actionDeadline: actionDeadline ? new Date(actionDeadline) : null,
                actionNotes,
                followUpDate: followUpDate ? new Date(followUpDate) : null,
                isUrgent: isUrgent || false
            });
        }

        // Fetch the complete review with associations
        const completeReview = await AssessmentReview.findOne({
            where: { id: review.id },
            include: [{
                model: Assessment,
                as: 'assessment',
                include: [{
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }, {
                    model: Answer,
                    as: 'answers',
                    include: [{
                        model: Question,
                        as: 'question',
                        attributes: ['id', 'questionText', 'type', 'scaleMin', 'scaleMax']
                    }]
                }]
            }]
        });

        res.json({
            success: true,
            review: completeReview,
            message: existingReview ? 'Review updated successfully' : 'Review created successfully'
        });

    } catch (error) {
        console.error('Error saving assessment review:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to save assessment review'
        });
    }
});

// Get all reviews for a psychologist
router.get('/psychologist', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { page = 1, limit = 10, status = 'all' } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = { psychologistId: req.user.id };
        
        // Filter by urgency if specified
        if (status === 'urgent') {
            whereClause.isUrgent = true;
        }

        const reviews = await AssessmentReview.findAndCountAll({
            where: whereClause,
            include: [{
                model: Assessment,
                as: 'assessment',
                include: [{
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }]
            }],
            order: [['reviewedAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        res.json({
            success: true,
            reviews: reviews.rows,
            total: reviews.count,
            page: parseInt(page),
            totalPages: Math.ceil(reviews.count / limit)
        });

    } catch (error) {
        console.error('Error fetching psychologist reviews:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch reviews'
        });
    }
});

// Mark action as completed
router.patch('/:reviewId/action-completed', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { actionNotes } = req.body;

        const review = await AssessmentReview.findOne({
            where: { 
                id: reviewId,
                psychologistId: req.user.id 
            }
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                error: 'Review not found'
            });
        }

        await review.update({
            actionCompleted: true,
            actionNotes: actionNotes || review.actionNotes
        });

        res.json({
            success: true,
            message: 'Action marked as completed'
        });

    } catch (error) {
        console.error('Error updating action status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update action status'
        });
    }
});

module.exports = router;
