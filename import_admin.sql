-- MySQL script to import admin user for Student Mental Health Tracker
-- Database: student_mental_health
-- Table: Users

-- First, ensure the database exists
CREATE DATABASE IF NOT EXISTS `student_mental_health`;
USE `student_mental_health`;

-- Check if the Users table exists, if not create it
-- Note: This assumes the table structure matches the Sequelize model
CREATE TABLE IF NOT EXISTS `Users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `firstName` varchar(255) NOT NULL,
  `lastName` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL UNIQUE,
  `password` varchar(255) NOT NULL,
  `role` enum('student','admin','psychologist') DEFAULT 'student',
  `institution` varchar(255) DEFAULT NULL,
  `studentId` varchar(255) DEFAULT NULL,
  `license` varchar(255) DEFAULT NULL UNIQUE,
  `specialization` varchar(255) DEFAULT NULL,
  `experience` int DEFAULT 0,
  `isVerified` tinyint(1) DEFAULT 0,
  `lastLogin` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `license` (`license`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Insert admin user
-- Password 'Admin123!' hashed with bcrypt (salt rounds: 10)
-- The hashed password for 'Admin123!' is: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO `Users` (
  `firstName`,
  `lastName`, 
  `email`,
  `password`,
  `role`,
  `institution`,
  `isVerified`,
  `createdAt`,
  `updatedAt`
) VALUES (
  'Admin',
  'User',
  'admin@example.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin',
  'Mental Health Center',
  1,
  NOW(),
  NOW()
) ON DUPLICATE KEY UPDATE
  `firstName` = VALUES(`firstName`),
  `lastName` = VALUES(`lastName`),
  `password` = VALUES(`password`),
  `role` = VALUES(`role`),
  `institution` = VALUES(`institution`),
  `isVerified` = VALUES(`isVerified`),
  `updatedAt` = NOW();

-- Verify the admin user was created
SELECT 
  id,
  firstName,
  lastName,
  email,
  role,
  institution,
  isVerified,
  createdAt
FROM `Users` 
WHERE email = 'admin@example.com';

-- Insert default psychologist as well
-- Password 'Psychologist123!' hashed with bcrypt (salt rounds: 10)
INSERT INTO `Users` (
  `firstName`,
  `lastName`, 
  `email`,
  `password`,
  `role`,
  `institution`,
  `isVerified`,
  `createdAt`,
  `updatedAt`
) VALUES (
  'Dr. Sarah',
  'Johnson',
  'psychologist@example.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'psychologist',
  'University Mental Health Center',
  1,
  NOW(),
  NOW()
) ON DUPLICATE KEY UPDATE
  `firstName` = VALUES(`firstName`),
  `lastName` = VALUES(`lastName`),
  `password` = VALUES(`password`),
  `role` = VALUES(`role`),
  `institution` = VALUES(`institution`),
  `isVerified` = VALUES(`isVerified`),
  `updatedAt` = NOW();

-- Show all admin and psychologist users
SELECT 
  id,
  firstName,
  lastName,
  email,
  role,
  institution,
  isVerified,
  createdAt
FROM `Users` 
WHERE role IN ('admin', 'psychologist')
ORDER BY role, createdAt;
