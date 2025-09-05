const express = require('express');
const router = express.Router();

const User = require('../models/User');


// Middleware to check if user is admin
const isAdmin = async (req, res, next) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const user = await User.findByPk(userId);
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }

        next();
    } catch (error) {
        console.error('Admin middleware error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Middleware to check if user is admin or psychologist
const isAdminOrPsychologist = async (req, res, next) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const user = await User.findByPk(userId);
        if (!user || (user.role !== 'admin' && user.role !== 'psychologist')) {
            return res.status(403).json({ message: 'Admin or psychologist access required' });
        }

        next();
    } catch (error) {
        console.error('Admin/Psychologist middleware error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};











module.exports = router; 