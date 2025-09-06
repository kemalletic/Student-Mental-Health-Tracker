const express = require('express');
const router = express.Router();
const CallRequest = require('../models/CallRequest');
const Notification = require('../models/Notification');
const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');
const { v4: uuidv4 } = require('uuid');

// WebSocket instance will be injected
let io = null;
function setSocketIO(socketIO) {
    io = socketIO;
}

// Generate Google Meet link
function generateGoogleMeetLink() {
    // Use the standard Google Meet new meeting link
    // This will create a new meeting when opened
    return 'https://meet.google.com/new';
}

// Generate a unique meeting ID in Google Meet format (xxx-yyyy-zzz)
function generateUniqueMeetingId() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    
    // Generate 3 parts: 3 chars, 4 chars, 3 chars
    const part1 = generateRandomString(chars, 3);
    const part2 = generateRandomString(chars, 4);
    const part3 = generateRandomString(chars, 3);
    
    return `${part1}-${part2}-${part3}`;
}

// Helper function to generate random string
function generateRandomString(chars, length) {
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Middleware to verify user authentication
const authenticateUser = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'No token provided' });
    }
    
    const token = authHeader.substring(7);
    // In a real application, you would verify the JWT token here
    // For now, we'll extract user info from the token (assuming it's base64 encoded user data)
    try {
        const userData = JSON.parse(Buffer.from(token, 'base64').toString());
        req.user = userData;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid token' });
    }
};

// Student initiates a call to their assigned psychologist
router.post('/initiate', authenticateUser, async (req, res) => {
    try {
        const { psychologistId } = req.body;
        const studentId = req.user.id;

        // Verify the student is assigned to this psychologist
        const relationship = await PsychologistPatient.findOne({
            where: {
                psychologistId: psychologistId,
                studentId: studentId
            }
        });

        if (!relationship) {
            return res.status(403).json({
                success: false,
                message: 'You are not assigned to this psychologist'
            });
        }

        // Check if there's already a pending call
        console.log(`🔍 Checking for pending calls: studentId=${studentId}, psychologistId=${psychologistId}`);
        const existingCall = await CallRequest.findOne({
            where: {
                studentId: studentId,
                psychologistId: psychologistId,
                status: 'pending'
            }
        });

        console.log(`📊 Pending call check result:`, existingCall ? `Found: ${existingCall.callId}` : 'None found');

        if (existingCall) {
            console.log(`⚠️  Found existing pending call: ${existingCall.callId}`);
            // Mark the old call as missed and continue
            await existingCall.update({ status: 'missed', endedAt: new Date() });
            console.log(`✅ Marked old call as missed, proceeding with new call`);
        } else {
            console.log(`✅ No pending calls found, proceeding with new call`);
        }

        // Generate call ID (meeting link will be created by student later)
        const callId = uuidv4();

        // Create call request
        const callRequest = await CallRequest.create({
            callId: callId,
            studentId: studentId,
            psychologistId: psychologistId,
            status: 'pending',
            meetingLink: null, // Will be set when student creates the meeting
            meetingId: null,   // Will be set when student creates the meeting
            startedAt: new Date()
        });

        // Get student information
        const student = await User.findByPk(studentId);

        // Create notification for psychologist
        const notification = await Notification.create({
            userId: psychologistId,
            type: 'call_request',
            title: 'Incoming Call',
            message: `${student.firstName} ${student.lastName} is calling you`,
            data: {
                callId: callId,
                studentId: studentId,
                studentName: `${student.firstName} ${student.lastName}`
            },
            isRead: false
        });

        // Send real-time WebSocket notification to psychologist
        if (io) {
            // Try multiple room formats to find the psychologist
            const roomFormats = [
                `psychologist_${psychologistId}`,
                `undefined_${psychologistId}`,
                `psychologist`,
                `${psychologistId}`
            ];
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                if (roomUsers && roomUsers.size > 0) {
                    io.to(room).emit('incomingCall', {
                        psychologistId: psychologistId,
                        callData: {
                            callId: callId,
                            studentId: studentId,
                            studentName: `${student.firstName} ${student.lastName}`,
                            notification: notification
                        }
                    });
                    console.log(`✅ WebSocket notification sent to psychologist ${psychologistId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Psychologist ${psychologistId} not connected to WebSocket`);
                console.log(`🔍 Available rooms:`, Array.from(io.sockets.adapter.rooms.keys()));
            }
        }

        // Set timeout to mark call as missed after 30 seconds
        setTimeout(async () => {
            try {
                const callToUpdate = await CallRequest.findOne({
                    where: {
                        callId: callId,
                        status: 'pending'
                    }
                });
                
                if (callToUpdate) {
                    await callToUpdate.update({
                        status: 'missed',
                        endedAt: new Date()
                    });
                    console.log(`⏰ Call ${callId} timed out and marked as missed`);
                }
            } catch (error) {
                console.error('Error updating timed out call:', error);
            }
        }, 30000); // 30 seconds

        res.json({
            success: true,
            message: 'Call request sent successfully',
            callRequest: {
                callId: callId,
                status: 'pending'
            }
        });

    } catch (error) {
        console.error('Error initiating call:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to initiate call',
            error: error.message
        });
    }
});

// Student responds to a call from psychologist (accept/decline)
router.post('/respond-to-psychologist', authenticateUser, async (req, res) => {
    try {
        const { callId, response } = req.body; // response: 'accepted' or 'declined'
        const studentId = req.user.id;

        console.log('🔍 Debug - Student responding to call:', { callId, response, studentId });

        // Find the call request
        const callRequest = await CallRequest.findOne({
            where: {
                callId: callId,
                studentId: studentId,
                status: 'pending'
            }
        });

        console.log('🔍 Debug - Call request found:', !!callRequest);

        if (!callRequest) {
            console.log('🔍 Debug - Call request not found or already responded to');
            return res.status(404).json({
                success: false,
                message: 'Call request not found or already responded to'
            });
        }

        // Update call status
        const newStatus = response === 'accepted' ? 'accepted' : 'declined';
        await callRequest.update({
            status: newStatus,
            endedAt: new Date()
        });

        // Get psychologist information
        const psychologist = await User.findByPk(callRequest.psychologistId);

        // Create notification for psychologist
        const notificationMessage = response === 'accepted' 
            ? `${req.user.firstName} ${req.user.lastName} accepted your call`
            : `${req.user.firstName} ${req.user.lastName} declined your call`;

        const notification = await Notification.create({
            userId: callRequest.psychologistId,
            type: 'call_response',
            title: 'Call Response',
            message: notificationMessage,
            data: {
                callId: callId,
                response: response,
                studentName: `${req.user.firstName} ${req.user.lastName}`
            },
            isRead: false
        });

        // Send real-time WebSocket notification to psychologist
        if (io) {
            console.log(`🔍 Debug - Sending callResponseFromStudent to psychologist ${callRequest.psychologistId}`);
            console.log(`🔍 Debug - Response: ${response}, Student: ${req.user.firstName} ${req.user.lastName}`);
            
            const roomFormats = [
                `psychologist_${callRequest.psychologistId}`,
                `undefined_${callRequest.psychologistId}`,
                `psychologist`,
                `${callRequest.psychologistId}`
            ];
            
            console.log(`🔍 Debug - Available rooms:`, Array.from(io.sockets.adapter.rooms.keys()));
            console.log(`🔍 Debug - Trying room formats:`, roomFormats);
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                console.log(`🔍 Debug - Room ${room}: ${roomUsers ? roomUsers.size : 0} users`);
                if (roomUsers && roomUsers.size > 0) {
                    const responseData = {
                        callId: callId,
                        response: response,
                        studentName: `${req.user.firstName} ${req.user.lastName}`,
                        studentId: studentId,
                        notification: notification
                    };
                    console.log('🔍 Debug - Sending callResponseFromStudent with responseData:', responseData);
                    
                    io.to(room).emit('callResponseFromStudent', {
                        psychologistId: callRequest.psychologistId,
                        responseData: responseData
                    });
                    console.log(`✅ WebSocket response sent to psychologist ${callRequest.psychologistId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Psychologist ${callRequest.psychologistId} not connected to WebSocket`);
            }
        }

        res.json({
            success: true,
            message: `Call ${response} successfully`,
            callRequest: {
                callId: callId,
                status: newStatus
            }
        });

    } catch (error) {
        console.error('Error responding to call from psychologist:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to respond to call from psychologist',
            error: error.message
        });
    }
});

// Psychologist responds to a call (accept/decline)
router.post('/respond', authenticateUser, async (req, res) => {
    try {
        const { callId, response } = req.body; // response: 'accepted' or 'declined'
        const psychologistId = req.user.id;

        // Find the call request
        const callRequest = await CallRequest.findOne({
            where: {
                callId: callId,
                psychologistId: psychologistId,
                status: 'pending'
            }
        });

        if (!callRequest) {
            return res.status(404).json({
                success: false,
                message: 'Call request not found or already responded to'
            });
        }

        // Update call status
        const newStatus = response === 'accepted' ? 'accepted' : 'declined';
        await callRequest.update({
            status: newStatus,
            endedAt: new Date()
        });

        // Get student information
        const student = await User.findByPk(callRequest.studentId);

        // Meeting link will be generated by student when they create the room

        // Create notification for student
        const notificationMessage = response === 'accepted' 
            ? `Your call has been accepted by Dr. ${req.user.firstName} ${req.user.lastName}`
            : `Your call was declined by Dr. ${req.user.firstName} ${req.user.lastName}`;

        const notification = await Notification.create({
            userId: callRequest.studentId,
            type: 'call_response',
            title: 'Call Response',
            message: notificationMessage,
            data: {
                callId: callId,
                response: response,
                psychologistName: `${req.user.firstName} ${req.user.lastName}`
            },
            isRead: false
        });

        // Send real-time WebSocket notification to student
        if (io) {
            const roomFormats = [
                `student_${callRequest.studentId}`,
                `undefined_${callRequest.studentId}`,
                `student`,
                `${callRequest.studentId}`
            ];
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                if (roomUsers && roomUsers.size > 0) {
                    io.to(room).emit('callResponse', {
                        studentId: callRequest.studentId,
                        responseData: {
                            callId: callId,
                            response: response,
                            psychologistName: `${req.user.firstName} ${req.user.lastName}`,
                            notification: notification
                        }
                    });
                    console.log(`✅ WebSocket response sent to student ${callRequest.studentId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Student ${callRequest.studentId} not connected to WebSocket`);
            }
        }

        // Note: Meeting link will be sent by student when they create the room

        res.json({
            success: true,
            message: `Call ${response} successfully`,
            callRequest: {
                callId: callId,
                status: newStatus
            }
        });

    } catch (error) {
        console.error('Error responding to call:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to respond to call',
            error: error.message
        });
    }
});

// Get call history for a user
router.get('/history', authenticateUser, async (req, res) => {
    try {
        const userId = req.user.id;
        const userType = req.user.role;

        let whereClause = {};
        if (userType === 'student') {
            whereClause.studentId = userId;
        } else if (userType === 'psychologist') {
            whereClause.psychologistId = userId;
        }

        const callHistory = await CallRequest.findAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                },
                {
                    model: User,
                    as: 'psychologist',
                    attributes: ['id', 'firstName', 'lastName', 'email']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 50
        });

        res.json({
            success: true,
            callHistory: callHistory
        });

    } catch (error) {
        console.error('Error fetching call history:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch call history',
            error: error.message
        });
    }
});

// Cancel a pending call (student can cancel)
router.post('/cancel', authenticateUser, async (req, res) => {
    try {
        const { callId } = req.body;
        const userId = req.user.id;

        // Find the call request
        const callRequest = await CallRequest.findOne({
            where: {
                callId: callId,
                studentId: userId,
                status: 'pending'
            }
        });

        if (!callRequest) {
            return res.status(404).json({
                success: false,
                message: 'Call request not found or already processed'
            });
        }

        // Update call status to cancelled
        await callRequest.update({
            status: 'missed',
            endedAt: new Date()
        });

        // Create notification for psychologist
        const notification = await Notification.create({
            userId: callRequest.psychologistId,
            type: 'call_cancelled',
            title: 'Call Cancelled',
            message: `${req.user.firstName} ${req.user.lastName} cancelled the call`,
            data: {
                callId: callId,
                studentId: userId,
                studentName: `${req.user.firstName} ${req.user.lastName}`
            },
            isRead: false
        });

        // Send real-time WebSocket notification to psychologist
        if (io) {
            const connectedUsers = io.sockets.adapter.rooms.get(`psychologist_${callRequest.psychologistId}`);
            if (connectedUsers && connectedUsers.size > 0) {
                io.to(`psychologist_${callRequest.psychologistId}`).emit('callCancelled', {
                    psychologistId: callRequest.psychologistId,
                    callData: {
                        callId: callId,
                        studentId: userId,
                        studentName: `${req.user.firstName} ${req.user.lastName}`,
                        notification: notification
                    }
                });
                console.log(`✅ WebSocket cancellation sent to psychologist ${callRequest.psychologistId}`);
            } else {
                console.log(`⚠️  Psychologist ${callRequest.psychologistId} not connected to WebSocket`);
            }
        }

        res.json({
            success: true,
            message: 'Call cancelled successfully'
        });

    } catch (error) {
        console.error('Error cancelling call:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to cancel call',
            error: error.message
        });
    }
});

// Complete a call (mark as completed)
router.post('/complete', authenticateUser, async (req, res) => {
    try {
        const { callId, duration, notes } = req.body;
        const userId = req.user.id;

        // Find the call request
        const callRequest = await CallRequest.findOne({
            where: {
                callId: callId,
                psychologistId: userId,
                status: 'accepted'
            }
        });

        if (!callRequest) {
            return res.status(404).json({
                success: false,
                message: 'Call request not found or not accepted'
            });
        }

        // Update call status to completed
        await callRequest.update({
            status: 'completed',
            endedAt: new Date(),
            duration: duration || null,
            notes: notes || null
        });

        res.json({
            success: true,
            message: 'Call marked as completed'
        });

    } catch (error) {
        console.error('Error completing call:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to complete call',
            error: error.message
        });
    }
});

// Psychologist initiates a call to their assigned student
router.post('/initiate-to-student', authenticateUser, async (req, res) => {
    try {
        const { studentId } = req.body;
        const psychologistId = req.user.id;

        // Verify the psychologist is assigned to this student
        const relationship = await PsychologistPatient.findOne({
            where: {
                psychologistId: psychologistId,
                studentId: studentId
            }
        });

        if (!relationship) {
            return res.status(403).json({
                success: false,
                message: 'You are not assigned to this student'
            });
        }

        // Check if there's already a pending call
        console.log(`🔍 Checking for pending calls: psychologistId=${psychologistId}, studentId=${studentId}`);
        const existingCall = await CallRequest.findOne({
            where: {
                studentId: studentId,
                psychologistId: psychologistId,
                status: 'pending'
            }
        });

        console.log(`📊 Pending call check result:`, existingCall ? `Found: ${existingCall.callId}` : 'None found');

        if (existingCall) {
            console.log(`⚠️  Found existing pending call: ${existingCall.callId}`);
            // Mark the old call as missed and continue
            await existingCall.update({ status: 'missed', endedAt: new Date() });
            console.log(`✅ Marked old call as missed, proceeding with new call`);
        } else {
            console.log(`✅ No pending calls found, proceeding with new call`);
        }

        // Generate call ID (meeting link will be created by psychologist later)
        const callId = uuidv4();

        // Create call request
        const callRequest = await CallRequest.create({
            callId: callId,
            studentId: studentId,
            psychologistId: psychologistId,
            status: 'pending',
            meetingLink: null, // Will be set when psychologist creates the meeting
            meetingId: null,   // Will be set when psychologist creates the meeting
            startedAt: new Date()
        });

        // Get student information
        const student = await User.findByPk(studentId);

        // Create notification for student
        const notification = await Notification.create({
            userId: studentId,
            type: 'call_request',
            title: 'Incoming Call',
            message: `Dr. ${req.user.firstName} ${req.user.lastName} is calling you`,
            data: {
                callId: callId,
                psychologistId: psychologistId,
                psychologistName: `${req.user.firstName} ${req.user.lastName}`
            },
            isRead: false
        });

        // Send real-time WebSocket notification to student
        if (io) {
            // Try multiple room formats to find the student
            const roomFormats = [
                `student_${studentId}`,
                `undefined_${studentId}`,
                `student`,
                `${studentId}`
            ];
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                if (roomUsers && roomUsers.size > 0) {
                    io.to(room).emit('incomingCallFromPsychologist', {
                        studentId: studentId,
                        callData: {
                            callId: callId,
                            psychologistId: psychologistId,
                            psychologistName: `${req.user.firstName} ${req.user.lastName}`,
                            notification: notification
                        }
                    });
                    console.log(`✅ WebSocket notification sent to student ${studentId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Student ${studentId} not connected to WebSocket`);
                console.log(`🔍 Available rooms:`, Array.from(io.sockets.adapter.rooms.keys()));
            }
        }

        // Set timeout to mark call as missed after 30 seconds
        setTimeout(async () => {
            try {
                const callToUpdate = await CallRequest.findOne({
                    where: {
                        callId: callId,
                        status: 'pending'
                    }
                });
                
                if (callToUpdate) {
                    await callToUpdate.update({
                        status: 'missed',
                        endedAt: new Date()
                    });
                    console.log(`⏰ Call ${callId} timed out and marked as missed`);
                }
            } catch (error) {
                console.error('Error updating timed out call:', error);
            }
        }, 30000); // 30 seconds

        res.json({
            success: true,
            message: 'Call request sent successfully',
            callRequest: {
                callId: callId,
                status: 'pending'
            }
        });

    } catch (error) {
        console.error('Error initiating call to student:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to initiate call to student',
            error: error.message
        });
    }
});

// Send meeting link to student
router.post('/send-meeting-link-to-student', authenticateUser, async (req, res) => {
    try {
        const { meetingLink, meetingId, studentId } = req.body;
        const psychologistId = req.user.id;

        // Verify the psychologist is assigned to this student
        const relationship = await PsychologistPatient.findOne({
            where: {
                psychologistId: psychologistId,
                studentId: studentId
            }
        });

        if (!relationship) {
            return res.status(403).json({
                success: false,
                message: 'You are not assigned to this student'
            });
        }

        // Create notification for student
        const notification = await Notification.create({
            userId: studentId,
            type: 'meeting_link',
            title: 'Meeting Link Received',
            message: `Dr. ${req.user.firstName} ${req.user.lastName} has shared a meeting link with you`,
            data: {
                meetingLink: meetingLink,
                meetingId: meetingId,
                psychologistName: `${req.user.firstName} ${req.user.lastName}`,
                psychologistId: psychologistId
            },
            isRead: false
        });

        // Send real-time WebSocket notification to student
        if (io) {
            console.log(`🔍 Debug - Sending meeting link to student ${studentId}`);
            console.log(`🔍 Debug - Meeting link: ${meetingLink}`);
            console.log(`🔍 Debug - Psychologist: ${req.user.firstName} ${req.user.lastName}`);
            
            const roomFormats = [
                `student_${studentId}`,
                `undefined_${studentId}`,
                `student`,
                `${studentId}`
            ];
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                console.log(`🔍 Debug - Checking room ${room}: ${roomUsers ? roomUsers.size : 0} users`);
                if (roomUsers && roomUsers.size > 0) {
                    io.to(room).emit('meetingLinkReceived', {
                        studentId: studentId,
                        meetingData: {
                            meetingLink: meetingLink,
                            meetingId: meetingId,
                            psychologistName: `${req.user.firstName} ${req.user.lastName}`,
                            psychologistId: psychologistId,
                            notification: notification
                        }
                    });
                    console.log(`✅ Meeting link sent to student ${studentId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Student ${studentId} not connected to WebSocket`);
                console.log(`🔍 Available rooms:`, Array.from(io.sockets.adapter.rooms.keys()));
            }
        } else {
            console.log(`❌ WebSocket io instance not available`);
        }

        res.json({
            success: true,
            message: 'Meeting link sent to student successfully',
            notification: notification
        });

    } catch (error) {
        console.error('Error sending meeting link to student:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send meeting link to student',
            error: error.message
        });
    }
});

// Send meeting link to psychologist
router.post('/send-meeting-link', authenticateUser, async (req, res) => {
    try {
        const { meetingLink, meetingId } = req.body;
        const studentId = req.user.id;

        // Find the student's assigned psychologist
        const PsychologistPatient = require('../models/PsychologistPatient');
        const User = require('../models/User');
        
        const relationship = await PsychologistPatient.findOne({
            where: { studentId: studentId },
            include: [{
                model: User,
                as: 'psychologist',
                where: { role: 'psychologist' }
            }]
        });

        if (!relationship) {
            return res.status(404).json({
                success: false,
                message: 'No psychologist assigned to this student'
            });
        }

        const psychologistId = relationship.psychologistId;

        // Create notification for psychologist
        const Notification = require('../models/Notification');
        const notification = await Notification.create({
            userId: psychologistId,
            type: 'meeting_link',
            title: 'Meeting Link Received',
            message: `${req.user.firstName} ${req.user.lastName} has shared a meeting link with you`,
            data: {
                meetingLink: meetingLink,
                meetingId: meetingId,
                studentName: `${req.user.firstName} ${req.user.lastName}`,
                studentId: studentId
            },
            isRead: false
        });

        // Send real-time WebSocket notification to psychologist
        if (io) {
            console.log(`🔍 Debug - Sending meeting link to psychologist ${psychologistId}`);
            console.log(`🔍 Debug - Meeting link: ${meetingLink}`);
            console.log(`🔍 Debug - Student: ${req.user.firstName} ${req.user.lastName}`);
            
            const roomFormats = [
                `psychologist_${psychologistId}`,
                `undefined_${psychologistId}`,
                `psychologist`,
                `${psychologistId}`
            ];
            
            let notificationSent = false;
            for (const room of roomFormats) {
                const roomUsers = io.sockets.adapter.rooms.get(room);
                console.log(`🔍 Debug - Checking room ${room}: ${roomUsers ? roomUsers.size : 0} users`);
                if (roomUsers && roomUsers.size > 0) {
                    io.to(room).emit('meetingLinkReceived', {
                        psychologistId: psychologistId,
                        meetingData: {
                            meetingLink: meetingLink,
                            meetingId: meetingId,
                            studentName: `${req.user.firstName} ${req.user.lastName}`,
                            studentId: studentId,
                            notification: notification
                        }
                    });
                    console.log(`✅ Meeting link sent to psychologist ${psychologistId} via room: ${room}`);
                    notificationSent = true;
                    break;
                }
            }
            
            if (!notificationSent) {
                console.log(`⚠️  Psychologist ${psychologistId} not connected to WebSocket`);
                console.log(`🔍 Available rooms:`, Array.from(io.sockets.adapter.rooms.keys()));
            }
        } else {
            console.log(`❌ WebSocket io instance not available`);
        }

        res.json({
            success: true,
            message: 'Meeting link sent to psychologist successfully',
            notification: notification
        });

    } catch (error) {
        console.error('Error sending meeting link:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send meeting link',
            error: error.message
        });
    }
});

module.exports = { router, setSocketIO };
