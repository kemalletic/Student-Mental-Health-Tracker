const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Chat = require('../models/Chat');
const User = require('../models/User');
const PsychologistPatient = require('../models/PsychologistPatient');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    console.log('Auth header:', authHeader);
    console.log('Token:', token ? token.substring(0, 20) + '...' : 'No token');

    if (!token) {
        console.log('No token provided');
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) {
            console.log('JWT verification failed:', err.message);
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        console.log('JWT verification successful, user:', { id: user.id, role: user.role });
        req.user = user;
        next();
    });
};

// Test endpoint to debug issues
router.get('/test', authenticateToken, async (req, res) => {
    try {
        console.log('=== TEST ENDPOINT ===');
        console.log('User authenticated:', req.user);
        
        // Test basic database connection
        const userCount = await User.count();
        console.log('User count:', userCount);
        
        res.json({ 
            message: 'Test successful', 
            user: req.user,
            userCount: userCount
        });
    } catch (error) {
        console.error('Test endpoint error:', error);
        res.status(500).json({ 
            message: 'Test failed', 
            error: error.message,
            stack: error.stack 
        });
    }
});

// Get chat conversations for a user
router.get('/conversations', authenticateToken, async (req, res) => {
    try {
        console.log('=== CHAT CONVERSATIONS REQUEST ===');
        console.log('Request headers:', req.headers);
        console.log('Request origin:', req.get('origin'));
        console.log('Getting conversations for user:', req.user.id, 'role:', req.user.role);
        
        // Test model availability
        console.log('Testing models...');
        console.log('Chat model:', !!Chat);
        console.log('User model:', !!User);
        console.log('PsychologistPatient model:', !!PsychologistPatient);
        
        // Test basic model functionality
        try {
            const userCount = await User.count();
            console.log('Total users in database:', userCount);
            
            const relationCount = await PsychologistPatient.count();
            console.log('Total psychologist-patient relations:', relationCount);
            
            const chatCount = await Chat.count();
            console.log('Total chat messages:', chatCount);
        } catch (modelError) {
            console.error('Error testing models:', modelError);
            throw modelError;
        }
        
        const userId = req.user.id;
        const userRole = req.user.role;

        let conversations = [];

        if (userRole === 'student') {
            // Get student's psychologist
            console.log('Looking for psychologist for student:', userId);
            let psychologistRelation = null;
            try {
                psychologistRelation = await PsychologistPatient.findOne({
                    where: { studentId: userId },
                    include: [{
                        model: User,
                        as: 'psychologist',
                        attributes: ['id', 'firstName', 'lastName', 'email', 'role']
                    }]
                });

                console.log('Psychologist relation found:', !!psychologistRelation);
                if (psychologistRelation) {
                    console.log('Psychologist relation details:', {
                        studentId: psychologistRelation.studentId,
                        psychologistId: psychologistRelation.psychologistId,
                        psychologist: psychologistRelation.psychologist
                    });
                }
            } catch (relationError) {
                console.error('Error finding psychologist relation:', relationError);
                throw relationError;
            }
            if (psychologistRelation) {
                // Get last message with psychologist
                const lastMessage = await Chat.findOne({
                    where: {
                        [Op.or]: [
                            { senderId: userId, receiverId: psychologistRelation.psychologistId },
                            { senderId: psychologistRelation.psychologistId, receiverId: userId }
                        ]
                    },
                    order: [['createdAt', 'DESC']]
                });

                conversations.push({
                    userId: psychologistRelation.psychologistId,
                    firstName: psychologistRelation.psychologist.firstName,
                    lastName: psychologistRelation.psychologist.lastName,
                    email: psychologistRelation.psychologist.email,
                    role: psychologistRelation.psychologist.role,
                    lastMessage: lastMessage ? lastMessage.message : null,
                    lastMessageTime: lastMessage ? lastMessage.createdAt : null,
                    unreadCount: await Chat.count({
                        where: {
                            senderId: psychologistRelation.psychologistId,
                            receiverId: userId,
                            isRead: false
                        }
                    })
                });
            }
        } else if (userRole === 'psychologist') {
            // Get psychologist's students
            console.log('Looking for students for psychologist:', userId);
            let studentRelations = [];
            try {
                studentRelations = await PsychologistPatient.findAll({
                    where: { psychologistId: userId },
                    include: [{
                        model: User,
                        as: 'student',
                        attributes: ['id', 'firstName', 'lastName', 'email', 'role']
                    }]
                });
                
                console.log('Student relations found:', studentRelations.length);
                if (studentRelations.length > 0) {
                    console.log('First student relation details:', {
                        studentId: studentRelations[0].studentId,
                        psychologistId: studentRelations[0].psychologistId,
                        student: studentRelations[0].student
                    });
                }
            } catch (relationError) {
                console.error('Error finding student relations:', relationError);
                throw relationError;
            }

            for (const relation of studentRelations) {
                const lastMessage = await Chat.findOne({
                    where: {
                        [Op.or]: [
                            { senderId: userId, receiverId: relation.studentId },
                            { senderId: relation.studentId, receiverId: userId }
                        ]
                    },
                    order: [['createdAt', 'DESC']]
                });

                conversations.push({
                    userId: relation.studentId,
                    firstName: relation.student.firstName,
                    lastName: relation.student.lastName,
                    email: relation.student.email,
                    role: relation.student.role,
                    lastMessage: lastMessage ? lastMessage.message : null,
                    lastMessageTime: lastMessage ? lastMessage.createdAt : null,
                    unreadCount: await Chat.count({
                        where: {
                            senderId: relation.studentId,
                            receiverId: userId,
                            isRead: false
                        }
                    })
                });
            }
        }

        // Sort conversations by last message time
        conversations.sort((a, b) => {
            if (!a.lastMessageTime && !b.lastMessageTime) return 0;
            if (!a.lastMessageTime) return 1;
            if (!b.lastMessageTime) return -1;
            return new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
        });

        console.log('Returning conversations:', conversations.length);
        res.json({ conversations });
    } catch (error) {
        console.error('Error fetching conversations:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ 
            message: 'Error fetching conversations', 
            error: error.message,
            stack: error.stack 
        });
    }
});

// Get chat messages between two users
router.get('/messages/:otherUserId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const otherUserId = req.params.otherUserId;

        // Verify relationship exists
        let relationship;
        if (req.user.role === 'student') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    studentId: userId, 
                    psychologistId: otherUserId 
                }
            });
        } else if (req.user.role === 'psychologist') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    psychologistId: userId, 
                    studentId: otherUserId 
                }
            });
        }

        if (!relationship) {
            return res.status(403).json({ message: 'No relationship found with this user' });
        }

        // Get messages
        const messages = await Chat.findAll({
            where: {
                [Op.or]: [
                    { senderId: userId, receiverId: otherUserId },
                    { senderId: otherUserId, receiverId: userId }
                ]
            },
            order: [['createdAt', 'ASC']],
            include: [
                {
                    model: User,
                    as: 'sender',
                    attributes: ['id', 'firstName', 'lastName', 'role']
                }
            ]
        });

        // Mark messages as read
        await Chat.update(
            { isRead: true },
            {
                where: {
                    senderId: otherUserId,
                    receiverId: userId,
                    isRead: false
                }
            }
        );

        res.json({ messages });
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ message: 'Error fetching messages', error: error.message });
    }
});

// Send a message
router.post('/send', authenticateToken, async (req, res) => {
    try {
        const { receiverId, message, messageType = 'text', attachmentUrl = null } = req.body;
        const senderId = req.user.id;

        // Verify relationship exists
        let relationship;
        if (req.user.role === 'student') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    studentId: senderId, 
                    psychologistId: receiverId 
                }
            });
        } else if (req.user.role === 'psychologist') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    psychologistId: senderId, 
                    studentId: receiverId 
                }
            });
        }

        if (!relationship) {
            return res.status(403).json({ message: 'No relationship found with this user' });
        }

        // Create message
        const newMessage = await Chat.create({
            senderId,
            receiverId,
            message,
            messageType,
            attachmentUrl,
            isRead: false,
            status: 'sent',
            deliveredAt: new Date()
        });

        // Get the created message with sender info
        const messageWithSender = await Chat.findByPk(newMessage.id, {
            include: [
                {
                    model: User,
                    as: 'sender',
                    attributes: ['id', 'firstName', 'lastName', 'role']
                }
            ]
        });

        res.status(201).json({ message: messageWithSender });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ message: 'Error sending message', error: error.message });
    }
});

// Mark messages as read
router.put('/read/:senderId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const senderId = req.params.senderId;

        // Verify relationship exists
        let relationship;
        if (req.user.role === 'student') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    studentId: userId, 
                    psychologistId: senderId 
                }
            });
        } else if (req.user.role === 'psychologist') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    psychologistId: userId, 
                    studentId: senderId 
                }
            });
        }

        if (!relationship) {
            return res.status(403).json({ message: 'No relationship found with this user' });
        }

        // Mark messages as read
        await Chat.update(
            { isRead: true },
            {
                where: {
                    senderId: senderId,
                    receiverId: userId,
                    isRead: false
                }
            }
        );

        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        console.error('Error marking messages as read:', error);
        res.status(500).json({ message: 'Error marking messages as read', error: error.message });
    }
});

// Get unread message count
router.get('/unread-count', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let unreadCount = 0;

        if (userRole === 'student') {
            // Get unread messages from psychologist
            const psychologistRelation = await PsychologistPatient.findOne({
                where: { studentId: userId }
            });

            if (psychologistRelation) {
                unreadCount = await Chat.count({
                    where: {
                        senderId: psychologistRelation.psychologistId,
                        receiverId: userId,
                        isRead: false
                    }
                });
            }
        } else if (userRole === 'psychologist') {
            // Get unread messages from all students
            const studentRelations = await PsychologistPatient.findAll({
                where: { psychologistId: userId }
            });

            for (const relation of studentRelations) {
                const count = await Chat.count({
                    where: {
                        senderId: relation.studentId,
                        receiverId: userId,
                        isRead: false
                    }
                });
                unreadCount += count;
            }
        }

        res.json({ unreadCount });
    } catch (error) {
        console.error('Error fetching unread count:', error);
        res.status(500).json({ message: 'Error fetching unread count', error: error.message });
    }
});

// Update message status (delivered/read)
router.put('/message-status/:messageId', authenticateToken, async (req, res) => {
    try {
        const { messageId } = req.params;
        const { status } = req.body;
        const userId = req.user.id;

        // Find the message
        const message = await Chat.findByPk(messageId);
        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        // Verify the user has permission to update this message
        if (message.receiverId !== userId) {
            return res.status(403).json({ message: 'Not authorized to update this message' });
        }

        // Update message status
        const updateData = { status };
        if (status === 'read') {
            updateData.isRead = true;
            updateData.readAt = new Date();
        } else if (status === 'delivered') {
            updateData.deliveredAt = new Date();
        }

        await message.update(updateData);

        res.json({ message: 'Message status updated successfully' });
    } catch (error) {
        console.error('Error updating message status:', error);
        res.status(500).json({ message: 'Error updating message status', error: error.message });
    }
});

// Mark multiple messages as read
router.put('/mark-read-bulk', authenticateToken, async (req, res) => {
    try {
        const { messageIds, senderId } = req.body;
        const userId = req.user.id;

        // Verify relationship exists
        let relationship;
        if (req.user.role === 'student') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    studentId: userId, 
                    psychologistId: senderId 
                }
            });
        } else if (req.user.role === 'psychologist') {
            relationship = await PsychologistPatient.findOne({
                where: { 
                    psychologistId: userId, 
                    studentId: senderId 
                }
            });
        }

        if (!relationship) {
            return res.status(403).json({ message: 'No relationship found with this user' });
        }

        // Update messages
        await Chat.update(
            { 
                isRead: true, 
                status: 'read',
                readAt: new Date()
            },
            {
                where: {
                    id: { [Op.in]: messageIds },
                    senderId: senderId,
                    receiverId: userId
                }
            }
        );

        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        console.error('Error marking messages as read:', error);
        res.status(500).json({ message: 'Error marking messages as read', error: error.message });
    }
});

module.exports = router;
