const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
    'student_mental_health',  // database name
    'root',                   // username
    '',                      // empty password
    {
        host: 'localhost',
        dialect: 'mysql',
        logging: false,
        define: {
            timestamps: true
        }
    }
);

module.exports = sequelize; 