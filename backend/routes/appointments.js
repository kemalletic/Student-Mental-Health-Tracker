const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');
const Notification = require('../models/Notification');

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

// Schedule a new appointment
router.post('/schedule', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { patientId, date, time, duration, type, notes, location, meetingLink } = req.body;
        
        console.log('Appointment scheduling request:', {
            patientId, date, time, duration, type, notes, location, meetingLink,
            psychologistId: req.user.id
        });
        
        console.log('Full request body:', req.body);
        console.log('Meeting link type:', typeof meetingLink);
        console.log('Meeting link value:', meetingLink);

        // Validate required fields
        if (!patientId || !date || !time || !duration || !type || !location) {
            console.log('Missing required fields:', { patientId, date, time, duration, type, location });
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Verify the student is assigned to this psychologist
        const patientRelationship = await PsychologistPatient.findOne({
            where: { 
                psychologistId: req.user.id, 
                studentId: patientId 
            }
        });

        if (!patientRelationship) {
            console.log('Student not assigned to psychologist:', { psychologistId: req.user.id, studentId: patientId });
            return res.status(403).json({ error: 'Student not assigned to you' });
        }

        // Check for scheduling conflicts
        const appointmentDateTime = new Date(`${date}T${time}`);
        const endDateTime = new Date(appointmentDateTime.getTime() + duration * 60000);

        console.log('Checking for conflicts:', {
            psychologistId: req.user.id,
            date: date,
            time: time,
            endTime: endDateTime.toTimeString().slice(0, 8)
        });

        // Get all appointments for this psychologist on this date
        const existingAppointments = await Appointment.findAll({
            where: {
                psychologistId: req.user.id,
                date: date,
                status: ['scheduled', 'confirmed']
            }
        });

        console.log('Existing appointments on this date:', existingAppointments.map(a => ({
            id: a.id,
            time: a.time,
            duration: a.duration
        })));

        // Check for conflicts
        let hasConflict = false;
        for (const existing of existingAppointments) {
            const existingStart = new Date(`${date}T${existing.time}`);
            const existingEnd = new Date(existingStart.getTime() + existing.duration * 60000);
            
            // Check if appointments overlap
            if (appointmentDateTime < existingEnd && endDateTime > existingStart) {
                console.log('Conflict detected:', {
                    existing: {
                        id: existing.id,
                        start: existingStart.toISOString(),
                        end: existingEnd.toISOString()
                    },
                    new: {
                        start: appointmentDateTime.toISOString(),
                        end: endDateTime.toISOString()
                    }
                });
                hasConflict = true;
                break;
            }
        }

        if (hasConflict) {
            return res.status(400).json({ error: 'Time slot conflicts with existing appointment' });
        }

        // Create appointment
        const appointmentData = {
            psychologistId: req.user.id,
            studentId: patientId,
            date,
            time,
            duration,
            type,
            notes,
            location,
            meetingLink,
            status: 'scheduled'
        };
        
        console.log('Creating appointment with data:', appointmentData);
        
        const appointment = await Appointment.create(appointmentData);
        
        console.log('Appointment created:', {
            id: appointment.id,
            meetingLink: appointment.meetingLink,
            meetingLinkExists: !!appointment.meetingLink
        });

        // Create notification for student
        await Notification.create({
            userId: patientId,
            type: 'appointment_scheduled',
            title: 'New Appointment Scheduled',
            message: `You have a new appointment scheduled for ${date} at ${time}`,
            data: {
                appointmentId: appointment.id,
                psychologistId: req.user.id,
                date: date,
                time: time,
                duration: duration,
                type: type,
                location: location,
                meetingLink: meetingLink
            },
            isRead: false
        });

        // Send real-time notification via WebSocket
        const io = req.app.get('io');
        if (io) {
            io.to(`user_${patientId}`).emit('notification', {
                type: 'appointment_scheduled',
                title: 'New Appointment Scheduled',
                message: `You have a new appointment scheduled for ${date} at ${time}`,
                data: {
                    appointmentId: appointment.id,
                    psychologistId: req.user.id,
                    date: date,
                    time: time,
                    duration: duration,
                    type: type,
                    location: location,
                    meetingLink: meetingLink
                },
                isRead: false,
                createdAt: new Date()
            });
        }

        res.status(201).json({ 
            message: 'Appointment scheduled successfully',
            appointmentId: appointment.id 
        });
    } catch (error) {
        console.error('Error scheduling appointment:', error);
        res.status(500).json({ error: 'Failed to schedule appointment' });
    }
});

// Get all appointments for a psychologist
router.get('/psychologist', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            where: { psychologistId: req.user.id },
            include: [{
                model: User,
                as: 'student',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }],
            order: [['date', 'ASC'], ['time', 'ASC']]
        });

        res.json(appointments);
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: 'Failed to fetch appointments' });
    }
});

// Update appointment status
router.put('/:appointmentId/status', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { status } = req.body;

        const appointment = await Appointment.findByPk(appointmentId);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await appointment.update({ status });

        // Create notification for student about status change
        await Notification.create({
            userId: appointment.studentId,
            type: 'appointment_updated',
            title: 'Appointment Updated',
            message: `Your appointment has been ${status}`,
            data: {
                appointmentId: appointment.id,
                status: status,
                date: appointment.date,
                time: appointment.time
            },
            isRead: false
        });

        res.json({ message: 'Appointment status updated successfully' });
    } catch (error) {
        console.error('Error updating appointment status:', error);
        res.status(500).json({ error: 'Failed to update appointment status' });
    }
});

// ===== STUDENT ROUTES =====

// Get all appointments for a student
router.get('/student', authenticateToken, requireStudent, async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            where: { studentId: req.user.id },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }],
            order: [['date', 'ASC'], ['time', 'ASC']]
        });

        res.json(appointments);
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: 'Failed to fetch appointments' });
    }
});

// Get appointments for a specific student (for psychologists)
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

        const appointments = await Appointment.findAll({
            where: { studentId: studentId },
            include: [{
                model: User,
                as: 'psychologist',
                attributes: ['id', 'firstName', 'lastName', 'email']
            }],
            order: [['date', 'ASC'], ['time', 'ASC']]
        });

        res.json(appointments);
    } catch (error) {
        console.error('Error fetching student appointments:', error);
        res.status(500).json({ error: 'Failed to fetch student appointments' });
    }
});

// Confirm appointment (student)
router.put('/:appointmentId/confirm', authenticateToken, requireStudent, async (req, res) => {
    try {
        const { appointmentId } = req.params;

        const appointment = await Appointment.findByPk(appointmentId);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.studentId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await appointment.update({ status: 'confirmed' });

        // Create notification for psychologist
        await Notification.create({
            userId: appointment.psychologistId,
            type: 'appointment_confirmed',
            title: 'Appointment Confirmed',
            message: `Student has confirmed the appointment for ${appointment.date} at ${appointment.time}`,
            data: {
                appointmentId: appointment.id,
                studentId: req.user.id,
                date: appointment.date,
                time: appointment.time
            },
            isRead: false
        });

        res.json({ message: 'Appointment confirmed successfully' });
    } catch (error) {
        console.error('Error confirming appointment:', error);
        res.status(500).json({ error: 'Failed to confirm appointment' });
    }
});

// Cancel appointment
router.put('/:appointmentId/cancel', authenticateToken, async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { reason } = req.body;

        const appointment = await Appointment.findByPk(appointmentId);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        // Check if user has access to this appointment
        if (req.user.role === 'student' && appointment.studentId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }
        if (req.user.role === 'psychologist' && appointment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await appointment.update({ status: 'cancelled' });

        // Create notification for the other party
        const notificationUserId = req.user.role === 'student' ? appointment.psychologistId : appointment.studentId;
        await Notification.create({
            userId: notificationUserId,
            type: 'appointment_cancelled',
            title: 'Appointment Cancelled',
            message: `Appointment for ${appointment.date} at ${appointment.time} has been cancelled`,
            data: {
                appointmentId: appointment.id,
                cancelledBy: req.user.role,
                reason: reason,
                date: appointment.date,
                time: appointment.time
            },
            isRead: false
        });

        res.json({ message: 'Appointment cancelled successfully' });
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        res.status(500).json({ error: 'Failed to cancel appointment' });
    }
});



// Complete appointment (psychologist)
router.put('/:appointmentId/complete', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { appointmentId } = req.params;

        const appointment = await Appointment.findByPk(appointmentId);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await appointment.update({ status: 'completed' });

        // Create notification for student
        await Notification.create({
            userId: appointment.studentId,
            type: 'appointment_completed',
            title: 'Appointment Completed',
            message: `Your appointment for ${appointment.date} at ${appointment.time} has been marked as completed`,
            data: {
                appointmentId: appointment.id,
                psychologistId: req.user.id,
                date: appointment.date,
                time: appointment.time
            },
            isRead: false
        });

        res.json({ message: 'Appointment completed successfully' });
    } catch (error) {
        console.error('Error completing appointment:', error);
        res.status(500).json({ error: 'Failed to complete appointment' });
    }
});

// Reschedule appointment
router.put('/:appointmentId/reschedule', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const { appointmentId } = req.params;
        const { date, time, duration, notes } = req.body;

        console.log('Reschedule request:', {
            appointmentId,
            date,
            time,
            duration,
            notes,
            psychologistId: req.user.id
        });

        // Validate appointmentId
        if (!appointmentId || isNaN(parseInt(appointmentId))) {
            console.error('Invalid appointmentId:', appointmentId);
            return res.status(400).json({ error: 'Invalid appointment ID' });
        }

        // Validate required fields
        if (!date || !time) {
            console.error('Missing required fields:', { date, time });
            return res.status(400).json({ error: 'Date and time are required' });
        }

        const appointment = await Appointment.findByPk(appointmentId);
        console.log('Found appointment:', appointment ? {
            id: appointment.id,
            psychologistId: appointment.psychologistId,
            studentId: appointment.studentId,
            status: appointment.status
        } : 'Not found');
        
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.psychologistId !== req.user.id) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Check for conflicts
        console.log('Checking for conflicts with:', {
            psychologistId: req.user.id,
            date: date,
            time: time,
            status: 'scheduled',
            excludeId: appointmentId
        });

        const existingAppointment = await Appointment.findOne({
            where: {
                psychologistId: req.user.id,
                date: date,
                time: time,
                status: 'scheduled',
                id: { [Op.ne]: appointmentId }
            }
        });

        console.log('Conflict check result:', existingAppointment ? 'Conflict found' : 'No conflict');

        if (existingAppointment) {
            return res.status(400).json({ error: 'Time slot already booked' });
        }

        // Update appointment
        console.log('Updating appointment with:', {
            date,
            time,
            duration: duration || appointment.duration,
            notes: notes || appointment.notes
        });

        await appointment.update({
            date,
            time,
            duration: duration || appointment.duration,
            notes: notes || appointment.notes
        });

        console.log('Appointment updated successfully');

        // Create notification for student
        try {
            await Notification.create({
                userId: appointment.studentId,
                type: 'appointment_rescheduled',
                title: 'Appointment Rescheduled',
                message: `Your appointment has been rescheduled to ${date} at ${time}`,
                data: {
                    appointmentId: appointment.id,
                    psychologistId: req.user.id,
                    oldDate: appointment.date,
                    oldTime: appointment.time,
                    newDate: date,
                    newTime: time
                },
                isRead: false
            });
            console.log('Notification created successfully');
        } catch (notificationError) {
            console.error('Error creating notification:', notificationError);
            // Don't fail the reschedule if notification fails
        }

        res.json({ message: 'Appointment rescheduled successfully' });
    } catch (error) {
        console.error('Error rescheduling appointment:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        res.status(500).json({ error: 'Failed to reschedule appointment' });
    }
});

module.exports = router;
