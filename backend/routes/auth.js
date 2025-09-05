const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ActivityLog = require('../models/ActivityLog');
const PsychologistPatient = require('../models/PsychologistPatient');

const Notification = require('../models/Notification');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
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
                return res.status(403).json({ message: 'Invalid token' });
            }
            req.user = user;
            next();
        });
    }
};

// Middleware to check if user is a psychologist
const requirePsychologist = (req, res, next) => {
    if (req.user.role !== 'psychologist') {
        return res.status(403).json({ message: 'Psychologist access required' });
    }
    next();
};

// Middleware to check if user is a student
const requireStudent = (req, res, next) => {
    if (req.user.role !== 'student') {
        return res.status(403).json({ message: 'Student access required' });
    }
    next();
};

// Password validation function
function isPasswordValid(password) {
    const minLength = 8;
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    
    return password.length >= minLength && 
           hasNumber && 
           hasSpecialChar && 
           hasUpperCase && 
           hasLowerCase;
}

// Get all users (for admin purposes)
router.get('/users', async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: { exclude: ['password'] }
        });
        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Error fetching users' });
    }
});

// Get all students (for psychologist assessment creation)
router.get('/users/students', authenticateToken, async (req, res) => {
    try {
        // Verify the user is a psychologist or admin
        if (req.user.role !== 'psychologist' && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. Psychologist or admin account required.' });
        }
        
        const students = await User.findAll({
            where: { role: 'student' },
            attributes: ['id', 'firstName', 'lastName', 'email', 'institution', 'studentId'],
            order: [['firstName', 'ASC'], ['lastName', 'ASC']]
        });
        
        res.json(students);
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({ message: 'Error fetching students' });
    }
});

// Verify token endpoint
router.get('/verify', authenticateToken, async (req, res) => {
    try {
        // The authenticateToken middleware already verified the token
        // and set req.user, so we just return the user data
        res.json({
            id: req.user.id,
            email: req.user.email,
            role: req.user.role,
            firstName: req.user.firstName,
            lastName: req.user.lastName
        });
    } catch (error) {
        console.error('Token verification error:', error);
        res.status(500).json({ message: 'Error verifying token' });
    }
});

// Get user profile
router.get('/profile/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Users can only access their own profile
        if (req.user.id != userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. You can only view your own profile.' });
        }
        
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        res.json(user);
    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({ message: 'Error fetching user profile' });
    }
});

// Update user profile
router.put('/profile/:userId', authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        const updateData = req.body;
        
        // Users can only update their own profile
        if (req.user.id != userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. You can only update your own profile.' });
        }
        
        // Remove sensitive fields that shouldn't be updated via this endpoint
        delete updateData.password;
        delete updateData.role;
        delete updateData.id;
        delete updateData.createdAt;
        
        // Validate required fields
        if (!updateData.firstName || !updateData.lastName || !updateData.email) {
            return res.status(400).json({ message: 'First name, last name, and email are required' });
        }
        
        // Check if email is already taken by another user
        const existingUser = await User.findOne({
            where: { 
                email: updateData.email,
                id: { [Op.ne]: userId }
            }
        });
        
        if (existingUser) {
            return res.status(400).json({ message: 'Email is already taken by another user' });
        }
        
        // Update user profile
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        await user.update(updateData);
        
        // Return updated user (without password)
        const updatedUser = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });
        
        res.json(updatedUser);
    } catch (error) {
        console.error('Error updating user profile:', error);
        res.status(500).json({ message: 'Error updating user profile' });
    }
});

// Register route (for students)
router.post('/register', async (req, res) => {
    try {
        const { firstName, lastName, email, password, institution, studentId } = req.body;

        // Validate password
        if (!isPasswordValid(password)) {
            return res.status(400).json({ 
                message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character' 
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create new user
        const user = await User.create({
            firstName,
            lastName,
            email,
            password,
            role: 'student',
            institution,
            studentId
        });

        // Log activity
        await ActivityLog.create({
            type: 'user',
            message: `New student registered: ${firstName} ${lastName}`,
            userId: user.id
        });

        // Remove password from response
        const userResponse = user.toJSON();
        delete userResponse.password;

        res.status(201).json({
            message: 'User registered successfully',
            user: userResponse
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Error registering user' });
    }
});

// Login route (for all users)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log('Login attempt:', { email });

        // Find user
        const user = await User.findOne({ where: { email } });
        if (!user) {
            console.log('User not found:', email);
            // Log failed login attempt
            await ActivityLog.create({
                type: 'security',
                message: `Failed login attempt: ${email}`,
                userId: null
            });
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        console.log('User found:', {
            id: user.id,
            email: user.email,
            role: user.role
        });

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        console.log('Password comparison:', {
            providedPassword: password,
            isMatch
        });

        if (!isMatch) {
            console.log('Invalid password for user:', email);
            // Log failed login attempt
            await ActivityLog.create({
                type: 'security',
                message: `Failed login attempt: ${email}`,
                userId: user.id
            });
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Update lastLogin timestamp
        user.lastLogin = new Date();
        await user.save();

        // Log successful login
        await ActivityLog.create({
            type: 'user',
            message: `User logged in: ${email}`,
            userId: user.id
        });

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                name: `${user.firstName} ${user.lastName}`
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Remove password from response
        const userResponse = user.toJSON();
        delete userResponse.password;

        console.log('Login successful for:', email);
        res.json({
            message: 'Login successful',
            user: userResponse,
            token: token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Error logging in' });
    }
});

// Get current user info (protected route)
router.get('/me', async (req, res) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        
        // Get user info
        const user = await User.findByPk(decoded.id, {
            attributes: { exclude: ['password'] }
        });
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Error getting user info:', error);
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token' });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired' });
        }
        res.status(500).json({ message: 'Error getting user info' });
    }
});

// Create psychologist account (admin only)
router.post('/create-psychologist', async (req, res) => {
    try {
        const { firstName, lastName, email, password, license, specialization, experience } = req.body;

        // Validate password
        if (!isPasswordValid(password)) {
            return res.status(400).json({ 
                message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character' 
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Check if license number already exists
        const existingLicense = await User.findOne({ where: { license } });
        if (existingLicense) {
            return res.status(400).json({ message: 'License number already registered' });
        }

        // Create new psychologist
        const psychologist = await User.create({
            firstName,
            lastName,
            email,
            password,
            role: 'psychologist',
            license,
            specialization,
            experience,
            institution: 'Mental Health Center'
        });

        // Log activity
        await ActivityLog.create({
            type: 'user',
            message: `New psychologist registered: ${firstName} ${lastName}`,
            userId: psychologist.id
        });

        // Remove password from response
        const userResponse = psychologist.toJSON();
        delete userResponse.password;

        res.status(201).json({
            message: 'Psychologist account created successfully',
            user: userResponse
        });
    } catch (error) {
        console.error('Create psychologist error:', error);
        res.status(500).json({ message: 'Error creating psychologist account' });
    }
});

// TEMP: List all users (for debugging)
router.get('/debug/users', async (req, res) => {
    const users = await User.findAll({
        attributes: ['id', 'email', 'role', 'firstName', 'lastName', 'password']
    });
    res.json(users);
});

// Admin statistics endpoint
router.get('/admin-stats', async (req, res) => {
    try {
        // Count students
        const totalStudents = await User.count({ where: { role: 'student' } });
        // Count psychologists
        const totalPsychologists = await User.count({ where: { role: 'psychologist' } });
        // Count all users (excluding admin)
        const totalUsers = await User.count({ where: { role: ['student', 'psychologist'] } });

        // Calculate active users (lastLogin within 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const activeUsers = await User.count({
            where: {
                role: ['student', 'psychologist'],
                lastLogin: { [require('sequelize').Op.gte]: sevenDaysAgo }
            }
        });
        const activeUsersPercent = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

        res.json({
            totalStudents,
            totalPsychologists,
            activeUsersPercent
        });
    } catch (error) {
        console.error('Error fetching admin stats:', error);
        res.status(500).json({ message: 'Error fetching admin stats' });
    }
});

// Get latest system activities
router.get('/admin/activities', async (req, res) => {
    try {
        const activities = await ActivityLog.findAll({
            order: [['createdAt', 'DESC']],
            limit: 10
        });
        res.json(activities);
    } catch (error) {
        console.error('Error fetching activities:', error);
        res.status(500).json({ message: 'Error fetching activities' });
    }
});

// Health check endpoint
router.get('/health', async (req, res) => {
    let dbStatus = 'connected';
    try {
        await require('../config/database').authenticate();
    } catch (err) {
        dbStatus = 'disconnected';
    }
    res.json({
        server: 'online',
        database: dbStatus
    });
});

// Get all students (for psychologist to add as patients)
router.get('/students', async (req, res) => {
    try {
        const students = await User.findAll({
            where: { role: 'student' },
            attributes: { exclude: ['password'] }
        });
        res.json(students);
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({ message: 'Error fetching students' });
    }
});

// Add a student as a patient for a psychologist
router.post('/psychologist/add-patient', async (req, res) => {
    try {
        const { psychologistId, studentId } = req.body;
        // Check if student exists and is a student
        const student = await User.findOne({ where: { id: studentId, role: 'student' } });
        if (!student) {
            return res.status(400).json({ message: 'Student not found' });
        }
        // Check if relationship already exists
        const exists = await PsychologistPatient.findOne({ where: { psychologistId, studentId } });
        if (exists) {
            return res.status(400).json({ message: 'This student is already your patient' });
        }
        // Create relationship
        await PsychologistPatient.create({ psychologistId, studentId });
        res.json({ message: 'Patient added successfully' });
    } catch (error) {
        console.error('Error adding patient:', error);
        res.status(500).json({ message: 'Error adding patient' });
    }
});

// Remove a student from a psychologist's patient list
router.delete('/psychologist/remove-patient', async (req, res) => {
    try {
        const { psychologistId, studentId } = req.body;
        
        // Check if relationship exists
        const relationship = await PsychologistPatient.findOne({ 
            where: { psychologistId, studentId } 
        });
        
        if (!relationship) {
            return res.status(404).json({ message: 'Patient relationship not found' });
        }
        
        // Remove the relationship
        await relationship.destroy();
        
        res.json({ message: 'Patient removed successfully' });
    } catch (error) {
        console.error('Error removing patient:', error);
        res.status(500).json({ message: 'Error removing patient' });
    }
});

// Get assigned psychologist for a student
router.get('/student/psychologist/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;
        console.log('Fetching psychologist for student:', studentId);
        
        const link = await PsychologistPatient.findOne({ where: { studentId } });
        if (!link) {
            console.log('No psychologist-patient link found for student:', studentId);
            return res.json({ success: false, psychologist: null });
        }
        
        const psychologist = await User.findOne({
            where: { id: link.psychologistId, role: 'psychologist' },
            attributes: { exclude: ['password'] }
        });
        
        if (!psychologist) {
            console.log('Psychologist not found for ID:', link.psychologistId);
            return res.json({ success: false, psychologist: null });
        }
        
        console.log('Found psychologist:', psychologist.firstName, psychologist.lastName);
        res.json({ success: true, psychologist });
    } catch (error) {
        console.error('Error fetching psychologist for student:', error);
        res.status(500).json({ success: false, message: 'Error fetching psychologist' });
    }
});

// Get psychologist status (for real-time status checking)
router.get('/psychologist/status/:psychologistId', async (req, res) => {
    try {
        const { psychologistId } = req.params;
        
        // For now, we'll return a simple status
        // In a real application, this would check if the psychologist is currently online
        // or available for sessions based on their schedule, etc.
        res.json({ 
            success: true, 
            status: 'available' // Default to available
        });
    } catch (error) {
        console.error('Error checking psychologist status:', error);
        res.status(500).json({ success: false, message: 'Error checking psychologist status' });
    }
});

// Assign student to psychologist
router.post('/psychologist/assign-patient', async (req, res) => {
    try {
        const { psychologistId, studentId } = req.body;
        
        // Check if both users exist
        const psychologist = await User.findOne({ where: { id: psychologistId, role: 'psychologist' } });
        const student = await User.findOne({ where: { id: studentId, role: 'student' } });
        
        if (!psychologist || !student) {
            return res.status(404).json({ message: 'Psychologist or student not found' });
        }
        
        // Check if relationship already exists
        const existingLink = await PsychologistPatient.findOne({ 
            where: { psychologistId, studentId } 
        });
        
        if (existingLink) {
            return res.status(400).json({ message: 'Student is already assigned to this psychologist' });
        }
        
        // Create the relationship
        await PsychologistPatient.create({ psychologistId, studentId });
        
        res.status(201).json({ message: 'Student assigned to psychologist successfully' });
    } catch (error) {
        console.error('Error assigning student to psychologist:', error);
        res.status(500).json({ message: 'Error assigning student to psychologist' });
    }
});

// Get students assigned to a specific psychologist
router.get('/psychologist/:psychologistId/students', authenticateToken, async (req, res) => {
    try {
        const { psychologistId } = req.params;
        
        // Verify the user is requesting their own students or is an admin
        if (req.user.id != psychologistId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied. You can only view your own assigned students.' });
        }
        
        // Get students assigned to this psychologist through PsychologistPatient table
        const assignedStudents = await PsychologistPatient.findAll({
            where: { psychologistId },
            include: [
                {
                    model: User,
                    as: 'student',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'institution', 'studentId']
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        
        // Extract student data from the relationships
        const students = assignedStudents.map(relationship => {
            if (relationship.student) {
                return {
                    id: relationship.student.id,
                    firstName: relationship.student.firstName,
                    lastName: relationship.student.lastName,
                    email: relationship.student.email,
                    institution: relationship.student.institution,
                    studentId: relationship.student.studentId,
                    assignedAt: relationship.createdAt
                };
            }
            return null;
        }).filter(student => student !== null);
        
        res.json({ students });
        
    } catch (error) {
        console.error('Error fetching psychologist students:', error);
        res.status(500).json({ message: 'Error fetching assigned students', error: error.message });
    }
});

// Get patients for a psychologist
router.get('/psychologist/:psychologistId/patients', async (req, res) => {
    try {
        const { psychologistId } = req.params;
        
        // Get all patient relationships for this psychologist
        const relationships = await PsychologistPatient.findAll({
            where: { psychologistId }
        });
        
        // Get additional data for each patient
        const patientsWithData = await Promise.all(relationships.map(async (relationship) => {
            // Get student information
            const student = await User.findByPk(relationship.studentId, {
                attributes: ['id', 'firstName', 'lastName', 'email']
            });
            
            if (!student) {
                return null; // Skip if student not found
            }
            
            return {
                id: student.id,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email
            };
        }));
        
        // Filter out null values and return
        const validPatients = patientsWithData.filter(patient => patient !== null);
        res.json(validPatients);
        
    } catch (error) {
        console.error('Error fetching patients:', error);
        res.status(500).json({ message: 'Error fetching patients' });
    }
});

// Get all patients for a psychologist
router.get('/psychologist/patients/:psychologistId', async (req, res) => {
    try {
        const { psychologistId } = req.params;
        const patientLinks = await PsychologistPatient.findAll({ where: { psychologistId } });
        const studentIds = patientLinks.map(link => link.studentId);
        const patients = await User.findAll({
            where: { id: studentIds },
            attributes: { exclude: ['password'] }
        });
        res.json(patients);
    } catch (error) {
        console.error('Error fetching patients:', error);
        res.status(500).json({ message: 'Error fetching patients' });
    }
});

// Get patients for current psychologist (authenticated)
router.get('/psychologist/patients', authenticateToken, requirePsychologist, async (req, res) => {
    try {
        const patientLinks = await PsychologistPatient.findAll({ where: { psychologistId: req.user.id } });
        const studentIds = patientLinks.map(link => link.studentId);
        const patients = await User.findAll({
            where: { id: studentIds },
            attributes: { exclude: ['password'] }
        });
        res.json(patients);
    } catch (error) {
        console.error('Error fetching patients:', error);
        res.status(500).json({ message: 'Error fetching patients' });
    }
});



// Get notifications for a user
router.get('/notifications/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const notifications = await Notification.findAll({
            where: { userId },
            order: [['createdAt', 'DESC']],
            limit: 50
        });
        res.json(notifications);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ message: 'Error fetching notifications' });
    }
});

// Mark notification as read
router.put('/notifications/:notificationId/read', async (req, res) => {
    try {
        const { notificationId } = req.params;
        const notification = await Notification.findByPk(notificationId);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }
        
        notification.isRead = true;
        notification.readAt = new Date();
        await notification.save();
        
        res.json({ message: 'Notification marked as read' });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ message: 'Error marking notification as read' });
    }
});

// Refresh token route
router.post('/refresh-token', async (req, res) => {
    try {
        const { userId } = req.body;
        
        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        // Find user
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Generate new JWT token
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                name: `${user.firstName} ${user.lastName}`
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        // Remove password from response
        const userResponse = user.toJSON();
        delete userResponse.password;

        res.json({
            message: 'Token refreshed successfully',
            user: userResponse,
            token: token
        });
    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(500).json({ message: 'Error refreshing token' });
    }
});

module.exports = { router, authenticateToken }; 