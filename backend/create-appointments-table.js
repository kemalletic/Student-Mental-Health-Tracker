const sequelize = require('./config/database');

async function createAppointmentsTable() {
    try {
        console.log('Creating appointments table...');
        
        await sequelize.query(`
            CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                psychologistId INT NOT NULL,
                studentId INT NOT NULL,
                date DATE NOT NULL,
                time TIME NOT NULL,
                duration INT NOT NULL COMMENT 'Duration in minutes',
                type ENUM('initial', 'follow_up', 'assessment_review', 'crisis_intervention', 'therapy', 'other') NOT NULL,
                location ENUM('video_call', 'in_person', 'phone_call') NOT NULL,
                notes TEXT,
                status ENUM('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show') DEFAULT 'scheduled',
                meetingLink VARCHAR(500),
                createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (psychologistId) REFERENCES Users(id) ON DELETE CASCADE,
                FOREIGN KEY (studentId) REFERENCES Users(id) ON DELETE CASCADE,
                INDEX idx_psychologist (psychologistId),
                INDEX idx_student (studentId),
                INDEX idx_date (date),
                INDEX idx_status (status)
            )
        `);
        
        console.log('✅ Appointments table created successfully!');
        
    } catch (error) {
        console.error('Error creating appointments table:', error);
    } finally {
        await sequelize.close();
    }
}

createAppointmentsTable();



