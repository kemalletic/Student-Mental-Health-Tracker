const sequelize = require('./config/database');

async function checkAppointmentsTable() {
    try {
        console.log('Checking appointments table...');
        
        // Check if appointments table exists
        const [tables] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM information_schema.TABLES 
            WHERE TABLE_SCHEMA = 'student_mental_health' 
            AND TABLE_NAME = 'appointments'
        `);
        
        if (tables.length === 0) {
            console.log('Creating appointments table...');
            await sequelize.query(`
                CREATE TABLE appointments (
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
                    meetingLink VARCHAR(255) COMMENT 'Meeting link for video calls',
                    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (psychologistId) REFERENCES Users(id),
                    FOREIGN KEY (studentId) REFERENCES Users(id),
                    INDEX idx_psychologistId (psychologistId),
                    INDEX idx_studentId (studentId),
                    INDEX idx_date (date),
                    INDEX idx_status (status)
                )
            `);
            console.log('✅ Appointments table created');
        } else {
            console.log('✅ Appointments table already exists');
        }
        
        // Check table structure
        const [columns] = await sequelize.query(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = 'student_mental_health'
            AND TABLE_NAME = 'appointments'
            ORDER BY ORDINAL_POSITION
        `);
        
        console.log('\nAppointments table structure:');
        columns.forEach(col => {
            console.log(`- ${col.COLUMN_NAME}: ${col.DATA_TYPE} ${col.IS_NULLABLE === 'NO' ? 'NOT NULL' : 'NULL'} ${col.COLUMN_DEFAULT ? `DEFAULT ${col.COLUMN_DEFAULT}` : ''}`);
        });
        
        console.log('\n🎉 Appointments table check completed!');
        
    } catch (error) {
        console.error('Error checking appointments table:', error);
    } finally {
        await sequelize.close();
    }
}

// Run the function
checkAppointmentsTable();



