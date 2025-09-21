const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const { Op } = require('sequelize');
const sequelize = require('./config/database');
const { setupAssociations } = require('./config/associations');

// Import all models to ensure they are registered with Sequelize
require('./models/User');
require('./models/PsychologistPatient');
require('./models/Notification');
require('./models/ActivityLog');
require('./models/ReviewRating');
require('./models/Chat');
require('./models/Assessment');
require('./models/Question');
require('./models/Answer');
require('./models/AssessmentReview');
require('./models/Appointment');
const { router: authRoutes } = require('./routes/auth');
const { router: callRoutes, setSocketIO } = require('./routes/calls');
const adminRoutes = require('./routes/admin');
const chatRoutes = require('./routes/chat');
const assessmentRoutes = require('./routes/assessments');
const appointmentRoutes = require('./routes/appointments');
const assessmentReviewRoutes = require('./routes/assessment-reviews');


const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Call routes removed

// Middleware
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
            'http://localhost:5000',
            'http://127.0.0.1:5000',
            'http://localhost:5500',
            'http://127.0.0.1:5500',
            'null' // Allow file:// protocol
        ];
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            console.log('CORS blocked origin:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Add CORS preflight handling
app.options('*', cors());

app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/assessment-reviews', assessmentReviewRoutes);


// WebSocket connection handling
const connectedUsers = new Map(); // userId -> socket
const userSessions = new Map(); // userId -> { socket, lastSeen, status }
const typingUsers = new Map(); // userId -> { isTyping, lastTyping, targetUserId }

// Helper function to update message status in database
async function updateMessageStatus(messageId, status) {
    try {
        const Chat = require('./models/Chat');
        const updateData = { status };
        if (status === 'delivered') {
            updateData.deliveredAt = new Date();
        } else if (status === 'read') {
            updateData.isRead = true;
            updateData.readAt = new Date();
        }
        
        await Chat.update(updateData, {
            where: { id: messageId }
        });
        console.log(`✅ Message ${messageId} status updated to ${status}`);
    } catch (error) {
        console.error('Error updating message status:', error);
    }
}

// Helper function to broadcast user status updates
function broadcastUserStatus(userId, status) {
    const userSession = userSessions.get(userId);
    if (!userSession) return;
    
    // Notify all connected users about status change
    connectedUsers.forEach((socket, connectedUserId) => {
        if (connectedUserId !== userId && socket.connected) {
            socket.emit('userStatusUpdate', {
                userId: userId,
                status: status,
                lastSeen: userSession.lastSeen,
                timestamp: new Date()
            });
        }
    });
}

// Helper function to handle typing indicators with debouncing
function handleTypingIndicator(userId, targetUserId, isTyping) {
    const typingKey = `${userId}_${targetUserId}`;
    
    if (isTyping) {
        typingUsers.set(typingKey, {
            isTyping: true,
            lastTyping: new Date(),
            targetUserId: targetUserId,
            userId: userId
        });
        
        // Clear typing indicator after 3 seconds of inactivity
        setTimeout(() => {
            const currentTyping = typingUsers.get(typingKey);
            if (currentTyping && currentTyping.isTyping) {
                typingUsers.delete(typingKey);
                const targetSocket = connectedUsers.get(targetUserId);
                if (targetSocket) {
                    targetSocket.emit('userTyping', {
                        senderId: userId,
                        isTyping: false,
                        timestamp: new Date()
                    });
                }
            }
        }, 3000);
    } else {
        typingUsers.delete(typingKey);
    }
}

// Helper function to get online users
function getOnlineUsers() {
    const onlineUsers = [];
    userSessions.forEach((session, userId) => {
        if (session.status === 'online') {
            onlineUsers.push({
                userId: userId,
                lastSeen: session.lastSeen,
                status: session.status
            });
        }
    });
    return onlineUsers;
}

// Helper function to get unread message count
async function getUnreadCount(userId, senderId) {
    try {
        const Chat = require('./models/Chat');
        const count = await Chat.count({
            where: {
                senderId: senderId,
                receiverId: userId,
                isRead: false
            }
        });
        return count;
    } catch (error) {
        console.error('Error getting unread count:', error);
        return 0;
    }
}

io.on('connection', (socket) => {
    // Test event handler
    socket.on('testEvent', (data) => {
        console.log('🧪 Test event received from frontend:', data);
        console.log('🔍 Current socket user ID:', socket.userId);
        console.log('🔍 Connected users:', Array.from(connectedUsers.keys()));
        
        socket.emit('testResponse', { message: 'Hello from backend', timestamp: new Date() });
        console.log('✅ Test response sent to frontend');
        
        // Test sending a message to all other connected users
        connectedUsers.forEach((userSocket, userId) => {
            if (userId !== socket.userId) {
                console.log('📤 Sending test message to user:', userId);
                userSocket.emit('testMessage', { 
                    from: socket.userId, 
                    message: 'Test message from user ' + socket.userId,
                    timestamp: new Date()
                });
                console.log('✅ Test message sent to user:', userId);
            }
        });
    });
    
    // Handle test newMessage event
    socket.on('testNewMessage', (data) => {
        console.log('🧪 Test newMessage event received:', data);
        console.log('🔍 Sender socket ID:', socket.id);
        console.log('🔍 Sender user ID:', socket.userId);
        console.log('🔍 About to emit newMessage to socket:', socket.id);
        
        // Echo the newMessage event back to the sender
        socket.emit('newMessage', data);
        console.log('📤 Echoed newMessage event back to sender');
        
        // Also try emitting to the specific socket
        console.log('🔍 Trying direct socket emit...');
        socket.emit('newMessage', {
            ...data,
            timestamp: new Date(),
            status: 'delivered'
        });
        console.log('📤 Direct socket emit completed');
    });

    // User joins (student or psychologist)
    socket.on('join', (data) => {
        console.log('User joining:', data);
        console.log('🔍 Debug - Raw data received:', JSON.stringify(data));
        const { userId, userType, name, role } = data;
        console.log('🔍 Debug - Extracted values:', { userId, userType, name, role });
        console.log('Setting connected user with ID:', userId, 'Type:', typeof userId);
        
        // Store user session information
        const userSession = {
            socket: socket,
            lastSeen: new Date(),
            status: 'online',
            userType: userType || role,
            userName: name
        };
        
        connectedUsers.set(userId, socket);
        userSessions.set(userId, userSession);
        
        socket.userId = userId;
        socket.userType = userType || role;
        socket.userName = name;
        
        console.log('✅ User added to connectedUsers:', {
            userId: userId,
            socketId: socket.id,
            userType: userType || role,
            userName: name,
            totalConnected: connectedUsers.size
        });
        console.log('🔍 Current connected users:', Array.from(connectedUsers.keys()));
        
        // Join a room based on user type
        const actualUserType = userType || role;
        socket.join(actualUserType);
        
        // Also join a specific room for the user
        socket.join(`${actualUserType}_${userId}`);
        
        console.log('Connected users after join:', Array.from(connectedUsers.keys()));
        console.log('Socket joined rooms:', Array.from(socket.rooms));
        
        // Broadcast user online status
        broadcastUserStatus(userId, 'online');
        
        // Send online users list to the newly connected user
        socket.emit('onlineUsers', getOnlineUsers());
        
        // Notify the user they're connected
        socket.emit('joined', { 
            userId, 
            userType: actualUserType, 
            name,
            onlineUsers: getOnlineUsers().length
        });
        
        console.log(`✅ User ${userId} (${name}) joined and is now online`);
    });

    // Handle room joining
    socket.on('joinRoom', (roomName) => {
        console.log(`🔍 Debug - User ${socket.userId} joining room: ${roomName}`);
        socket.join(roomName);
        console.log(`✅ User ${socket.userId} joined room: ${roomName}`);
        console.log('🔍 Available rooms:', Array.from(io.sockets.adapter.rooms.keys()));
    });

    // Handle incoming call notifications
    socket.on('incomingCall', (data) => {
        const { psychologistId, callData } = data;
        const psychologistSocket = connectedUsers.get(psychologistId);
        
        if (psychologistSocket) {
            psychologistSocket.emit('incomingCall', callData);
        }
    });

    // Handle call response notifications
    socket.on('callResponse', (data) => {
        const { studentId, responseData } = data;
        const studentSocket = connectedUsers.get(studentId);
        
        if (studentSocket) {
            studentSocket.emit('callResponse', responseData);
        }
    });

    // Handle call cancellation notifications
    socket.on('callCancelled', (data) => {
        const { psychologistId, callData } = data;
        const psychologistSocket = connectedUsers.get(psychologistId);
        
        if (psychologistSocket) {
            psychologistSocket.emit('callCancelled', callData);
        }
    });

    // Handle notification updates
    socket.on('notificationUpdate', (data) => {
        const { userId, notification } = data;
        const userSocket = connectedUsers.get(userId);
        
        if (userSocket) {
            userSocket.emit('newNotification', notification);
        }
    });

    // Handle psychologist status check requests
    socket.on('checkPsychologistStatus', (data) => {
        const { psychologistId, studentId } = data;
        const psychologistSocket = connectedUsers.get(psychologistId);
        const studentSocket = connectedUsers.get(studentId);
        
        if (psychologistSocket && psychologistSocket.connected) {
            // Psychologist is online, notify the student
            if (studentSocket) {
                studentSocket.emit('psychologistStatusUpdate', { status: 'available' });
            }
        } else {
            // Psychologist is offline, notify the student
            if (studentSocket) {
                studentSocket.emit('psychologistStatusUpdate', { status: 'offline' });
            }
        }
    });

    // Handle chat messages with enhanced real-time features
    socket.on('sendMessage', async (data) => {
        const { receiverId, message, senderId, senderName, messageId, messageType = 'text' } = data;
        const receiverSocket = connectedUsers.get(receiverId);
        const senderSession = userSessions.get(senderId);
        
        console.log('📨 Real-time message:', { senderId, receiverId, message: message.substring(0, 50) + '...' });
        console.log('🔍 Connected users:', Array.from(connectedUsers.keys()));
        console.log('🔍 Connected users details:', Array.from(connectedUsers.entries()).map(([id, socket]) => ({
            id: id,
            socketId: socket.id,
            userId: socket.userId,
            connected: socket.connected
        })));
        console.log('🔍 Looking for receiver ID:', receiverId, 'Type:', typeof receiverId);
        console.log('🔍 Receiver socket found:', !!receiverSocket);
        console.log('🔍 Receiver socket details:', receiverSocket ? {
            id: receiverSocket.id,
            userId: receiverSocket.userId,
            connected: receiverSocket.connected
        } : 'Not found');
        
        // Update sender's last seen
        if (senderSession) {
            senderSession.lastSeen = new Date();
        }
        
        // Create message data with enhanced information
        const messageData = {
            senderId,
            senderName,
            receiverId,
            message,
            messageId,
            messageType,
            timestamp: new Date(),
            status: receiverSocket ? 'delivered' : 'sent'
        };
        
        if (receiverSocket && receiverSocket.connected) {
            console.log('📤 Emitting newMessage to receiver socket:', receiverSocket.id);
            console.log('📤 Receiver user ID:', receiverSocket.userId);
            console.log('📤 Message data:', messageData);
            receiverSocket.emit('newMessage', messageData);
            console.log('✅ Message delivered to receiver');
            
            // Emit conversation update to receiver
            receiverSocket.emit('conversationUpdate', {
                type: 'newMessage',
                senderId,
                message,
                timestamp: new Date(),
                unreadCount: await getUnreadCount(receiverId, senderId)
            });
            
            // Update message status to delivered in database
            await updateMessageStatus(messageId, 'delivered');
            
            // Send notification to receiver if they're not in the chat
            receiverSocket.emit('messageNotification', {
                senderId,
                senderName,
                message: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
                timestamp: new Date(),
                messageId
            });
        } else {
            console.log('❌ Receiver not online, message will be delivered when they connect');
            // Store message for later delivery
            await updateMessageStatus(messageId, 'sent');
        }
        
        // Confirm message sent to sender
        socket.emit('messageSent', {
            messageId,
            timestamp: new Date(),
            status: receiverSocket ? 'delivered' : 'sent'
        });
        
        // Broadcast message activity to all connected users
        connectedUsers.forEach((userSocket, userId) => {
            if (userId !== senderId && userId !== receiverId && userSocket.connected) {
                userSocket.emit('messageActivity', {
                    senderId,
                    receiverId,
                    timestamp: new Date()
                });
            }
        });
    });

    // Handle typing indicators with enhanced debouncing
    socket.on('typing', (data) => {
        const { receiverId, senderId, senderName, isTyping } = data;
        const receiverSocket = connectedUsers.get(receiverId);
        
        console.log('⌨️ Typing indicator:', { senderId, receiverId, isTyping });
        console.log('🔍 Connected users:', Array.from(connectedUsers.keys()));
        console.log('🔍 Looking for receiver ID:', receiverId, 'Type:', typeof receiverId);
        console.log('🔍 Receiver socket found:', !!receiverSocket);
        
        // Handle typing indicator with debouncing
        handleTypingIndicator(senderId, receiverId, isTyping);
        
        if (receiverSocket && receiverSocket.connected) {
            console.log('📤 Emitting userTyping to receiver socket:', receiverSocket.id);
            receiverSocket.emit('userTyping', {
                senderId,
                senderName,
                isTyping,
                timestamp: new Date()
            });
            console.log('✅ Typing indicator delivered to receiver');
        } else {
            console.log('❌ Receiver not online for typing indicator');
        }
    });

    // Handle read receipts
    socket.on('messageRead', async (data) => {
        const { senderId, receiverId, messageIds } = data;
        const senderSocket = connectedUsers.get(senderId);
        
        console.log('📖 Read receipt:', { senderId, receiverId, messageIds });
        
        // Update message status to read in database
        try {
            const Chat = require('./models/Chat');
            await Chat.update(
                { 
                    status: 'read', 
                    isRead: true, 
                    readAt: new Date() 
                },
                {
                    where: {
                        id: { [Op.in]: messageIds },
                        senderId: senderId,
                        receiverId: receiverId
                    }
                }
            );
            console.log(`✅ Messages ${messageIds} marked as read`);
        } catch (error) {
            console.error('Error updating read status:', error);
        }
        
        if (senderSocket) {
            senderSocket.emit('messageRead', {
                receiverId,
                messageIds,
                timestamp: new Date()
            });
        }
    });

    // Handle message status updates
    socket.on('messageStatusUpdate', (data) => {
        const { receiverId, messageId, status } = data;
        const receiverSocket = connectedUsers.get(receiverId);
        
        console.log('📊 Message status update:', { receiverId, messageId, status });
        
        if (receiverSocket) {
            receiverSocket.emit('messageStatusUpdate', {
                messageId,
                status,
                timestamp: new Date()
            });
        }
    });

    // Handle user status requests
    socket.on('getUserStatus', (data) => {
        const { userId } = data;
        const userSession = userSessions.get(userId);
        
        if (userSession) {
            socket.emit('userStatusResponse', {
                userId: userId,
                status: userSession.status,
                lastSeen: userSession.lastSeen,
                timestamp: new Date()
            });
        } else {
            socket.emit('userStatusResponse', {
                userId: userId,
                status: 'offline',
                lastSeen: null,
                timestamp: new Date()
            });
        }
    });

    // Handle typing status requests
    socket.on('getTypingStatus', (data) => {
        const { userId, targetUserId } = data;
        const typingKey = `${userId}_${targetUserId}`;
        const typingData = typingUsers.get(typingKey);
        
        socket.emit('typingStatusResponse', {
            userId: userId,
            targetUserId: targetUserId,
            isTyping: typingData ? typingData.isTyping : false,
            timestamp: new Date()
        });
    });

    // Handle message search requests
    socket.on('searchMessages', async (data) => {
        const { searchTerm, conversationId, limit = 50 } = data;
        const userId = socket.userId;
        
        try {
            const Chat = require('./models/Chat');
            const User = require('./models/User');
            
            const messages = await Chat.findAll({
                where: {
                    [Op.or]: [
                        { senderId: userId, receiverId: conversationId },
                        { senderId: conversationId, receiverId: userId }
                    ],
                    message: {
                        [Op.like]: `%${searchTerm}%`
                    }
                },
                include: [{
                    model: User,
                    as: 'sender',
                    attributes: ['id', 'firstName', 'lastName']
                }],
                order: [['createdAt', 'DESC']],
                limit: limit
            });
            
            socket.emit('searchResults', {
                searchTerm,
                conversationId,
                messages: messages.reverse(), // Show oldest first
                timestamp: new Date()
            });
        } catch (error) {
            console.error('Error searching messages:', error);
            socket.emit('searchError', {
                message: 'Error searching messages',
                timestamp: new Date()
            });
        }
    });

    // Handle message reactions
    socket.on('messageReaction', (data) => {
        const { messageId, reaction, senderId } = data;
        const messageSenderSocket = connectedUsers.get(senderId);
        
        if (messageSenderSocket) {
            messageSenderSocket.emit('messageReactionReceived', {
                messageId,
                reaction,
                timestamp: new Date()
            });
        }
    });

    // User disconnects
    socket.on('disconnect', () => {
        if (socket.userId) {
            console.log(`👋 User ${socket.userId} (${socket.userName}) disconnected`);
            
            // Remove from connectedUsers
            connectedUsers.delete(socket.userId);
            console.log('🔍 Removed user from connectedUsers. Remaining users:', Array.from(connectedUsers.keys()));
            
            // Update user session status
            const userSession = userSessions.get(socket.userId);
            if (userSession) {
                userSession.status = 'offline';
                userSession.lastSeen = new Date();
            }
            
            // Broadcast user offline status
            broadcastUserStatus(socket.userId, 'offline');
            
            // Notify connected students if a psychologist goes offline
            if (socket.userType === 'psychologist') {
                // Find all students connected to this psychologist
                connectedUsers.forEach((userSocket, userId) => {
                    if (userSocket && userSocket.userType === 'student' && userSocket.connected) {
                        userSocket.emit('psychologistOffline', { 
                            psychologistId: socket.userId,
                            timestamp: new Date()
                        });
                    }
                });
            }
            
            // Clean up typing indicators
            const typingKeysToDelete = [];
            typingUsers.forEach((typingData, key) => {
                if (typingData.userId === socket.userId || typingData.targetUserId === socket.userId) {
                    typingKeysToDelete.push(key);
                }
            });
            typingKeysToDelete.forEach(key => typingUsers.delete(key));
            
            // Remove from connected users
            connectedUsers.delete(socket.userId);
            
            console.log(`✅ User ${socket.userId} cleanup completed`);
        }
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        connectedUsers: connectedUsers.size,
        onlineUsers: getOnlineUsers().length,
        activeTyping: typingUsers.size,
        features: {
            realTimeMessaging: true,
            typingIndicators: true,
            readReceipts: true,
            onlineStatus: true,
            messageSearch: true,
            messageReactions: true
        }
    });
});

// Start server
async function startServer() {
    try {
        // Setup model associations
        setupAssociations();
        
        // Sync database without dropping tables
        await sequelize.sync();
        console.log('Database synced successfully');


        // Inject WebSocket instance into call routes
        setSocketIO(io);

        // Start listening
        server.listen(process.env.PORT || 5000, () => {
            console.log(`Server running on port ${process.env.PORT || 5000}`);
            console.log(`WebSocket server ready for real-time communication`);
        });
    } catch (error) {
        console.error('Error starting server:', error);
    }
}

startServer(); 