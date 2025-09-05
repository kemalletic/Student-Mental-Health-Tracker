const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const sequelize = require('./config/database');
const { createDefaultAdmin, createDefaultPsychologist } = require('./config/initDb');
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
            'http://127.0.0.1:5500'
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

io.on('connection', (socket) => {
    // User joins (student or psychologist)
    socket.on('join', (data) => {
        console.log('User joining:', data);
        console.log('🔍 Debug - Raw data received:', JSON.stringify(data));
        const { userId, userType, name, role } = data;
        console.log('🔍 Debug - Extracted values:', { userId, userType, name, role });
        console.log('Setting connected user with ID:', userId, 'Type:', typeof userId);
        connectedUsers.set(userId, socket);
        socket.userId = userId;
        socket.userType = userType || role; // Use role as fallback if userType is missing
        socket.userName = name;
        
        // Join a room based on user type
        const actualUserType = userType || role;
        socket.join(actualUserType);
        
        // Also join a specific room for the user
        socket.join(`${actualUserType}_${userId}`);
        
        console.log('Connected users after join:', Array.from(connectedUsers.keys()));
        console.log('Socket joined rooms:', Array.from(socket.rooms));
        
        // Notify the user they're connected
        socket.emit('joined', { userId, userType, name });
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

    // Handle chat messages
    socket.on('sendMessage', (data) => {
        const { receiverId, message, senderId, senderName } = data;
        const receiverSocket = connectedUsers.get(receiverId);
        
        if (receiverSocket) {
            receiverSocket.emit('newMessage', {
                senderId,
                senderName,
                message,
                timestamp: new Date()
            });
        }
    });

    // Handle typing indicators
    socket.on('typing', (data) => {
        const { receiverId, senderId, senderName, isTyping } = data;
        const receiverSocket = connectedUsers.get(receiverId);
        
        if (receiverSocket) {
            receiverSocket.emit('userTyping', {
                senderId,
                senderName,
                isTyping
            });
        }
    });

    // Handle read receipts
    socket.on('messageRead', (data) => {
        const { senderId, receiverId } = data;
        const senderSocket = connectedUsers.get(senderId);
        
        if (senderSocket) {
            senderSocket.emit('messageRead', {
                receiverId,
                timestamp: new Date()
            });
        }
    });

    // User disconnects
    socket.on('disconnect', () => {
        if (socket.userId) {
            // Notify connected students if a psychologist goes offline
            if (socket.userType === 'psychologist') {
                // Find all students connected to this psychologist
                connectedUsers.forEach((userSocket, userId) => {
                    if (userSocket && userSocket.userType === 'student') {
                        // You could add logic here to check if this student is assigned to this psychologist
                        userSocket.emit('psychologistOffline', { psychologistId: socket.userId });
                    }
                });
            }
            
            connectedUsers.delete(socket.userId);
        }
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        connectedUsers: connectedUsers.size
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

        // Create or update default admin and psychologist
        await createDefaultAdmin();
        await createDefaultPsychologist();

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