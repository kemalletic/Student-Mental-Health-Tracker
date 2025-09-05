const User = require('../models/User');

async function createDefaultAdmin() {
    try {
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
        const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';

        // Check if admin already exists
        const existingAdmin = await User.findOne({
            where: { email: adminEmail }
        });

        if (!existingAdmin) {
            // Create new admin
            await User.create({
                firstName: 'Admin',
                lastName: 'User',
                email: adminEmail,
                password: adminPassword,
                role: 'admin',
                institution: 'Mental Health Center'
            });
            console.log('Default admin account created with password from env or fallback.');
        } else {
            console.log('Admin account already exists.');
        }
    } catch (error) {
        console.error('Error creating/updating default admin:', error);
    }
}

async function createDefaultPsychologist() {
    try {
        const psychologistEmail = 'psychologist@example.com';
        const psychologistPassword = 'Psychologist123!';

        // Check if psychologist already exists
        const existingPsychologist = await User.findOne({
            where: { email: psychologistEmail }
        });

        if (!existingPsychologist) {
            // Create new psychologist
            await User.create({
                firstName: 'Dr. Sarah',
                lastName: 'Johnson',
                email: psychologistEmail,
                password: psychologistPassword,
                role: 'psychologist',
                institution: 'University Mental Health Center'
            });
            console.log('Default psychologist account created.');
        }
    } catch (error) {
        console.error('Error creating default psychologist:', error);
    }
}

module.exports = { createDefaultAdmin, createDefaultPsychologist }; 