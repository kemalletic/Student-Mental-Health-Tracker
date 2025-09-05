# Student Mental Health Tracker

A comprehensive web application designed to support student mental health through tracking and professional support.

## 🚀 Quick Start

### Prerequisites

Before running the application, make sure you have the following installed:

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **MySQL** (v8.0 or higher) - [Download here](https://dev.mysql.com/downloads/)
- **Git** - [Download here](https://git-scm.com/)

### 1. Database Setup

1. **Install MySQL** if you haven't already
2. **Start MySQL service**
3. **Create the database:**
   ```sql
   CREATE DATABASE student_mental_health;
   ```
4. **Verify your MySQL credentials** in `backend/config/database.js`:
   ```javascript
   const sequelize = new Sequelize(
       'student_mental_health',  // database name
       'root',                   // username (change if different)
       '',                       // password (add your password if set)
       {
           host: 'localhost',
           dialect: 'mysql',
           logging: false
       }
   );
   ```

### 2. Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the backend server:**
   ```bash
   # For development (with auto-restart)
   npm run dev
   
   # For production
   npm start
   ```

4. **Verify the backend is running:**
   - Open your browser and go to: `http://localhost:5000/api/health`
   - You should see: `{"status":"OK","timestamp":"...","connectedUsers":0}`

### 3. Frontend Setup

1. **Open a new terminal window/tab**

2. **Navigate to the project root directory:**
   ```bash
   cd "Student Mental Health Tracker"
   ```

3. **Start a local server** (choose one option):

   **Option A: Using Python (if installed):**
   ```bash
   # Python 3
   python -m http.server 5500
   
   # Python 2
   python -m SimpleHTTPServer 5500
   ```

   **Option B: Using Node.js (if you have http-server installed):**
   ```bash
   # Install http-server globally (one-time setup)
   npm install -g http-server
   
   # Start the server
   http-server -p 5500
   ```

   **Option C: Using Live Server (VS Code extension):**
   - Install the "Live Server" extension in VS Code
   - Right-click on `index.html` and select "Open with Live Server"

4. **Access the application:**
   - Open your browser and go to: `http://localhost:5500`
   - You should see the Student Mental Health Tracker landing page

## 📁 Project Structure

```
Student Mental Health Tracker/
├── backend/                 # Backend server
│   ├── config/             # Database configuration
│   ├── models/             # Database models
│   ├── routes/             # API routes
│   ├── package.json        # Backend dependencies
│   └── server.js           # Main server file
├── scripts/                # Frontend JavaScript files
├── styles/                 # CSS files
├── *.html                  # Frontend pages
└── README.md              # This file
```

## 🔧 Configuration

### Database Configuration

Edit `backend/config/database.js` to match your MySQL setup:

```javascript
const sequelize = new Sequelize(
    'student_mental_health',  // Your database name
    'your_username',          // Your MySQL username
    'your_password',          // Your MySQL password
    {
        host: 'localhost',
        dialect: 'mysql',
        logging: false
    }
);
```

### Environment Variables (Optional)

Create a `.env` file in the `backend/` directory for sensitive data:

```env
DB_NAME=student_mental_health
DB_USER=root
DB_PASSWORD=your_password
DB_HOST=localhost
JWT_SECRET=your_jwt_secret_key
PORT=5000
```

## 🎯 Features

- **User Authentication**: Student and psychologist registration/login
- **Mental Health Tracking**: Monitor your well-being and progress
- **Progress Tracking**: Monitor mental health journey with analytics
- **Professional Support**: Connect with licensed psychologists
- **Video Calls**: Integration with external platforms (Google Meet, Zoom, Teams)
- **Resources**: Self-help guides, emergency contacts, and tools
- **Admin Dashboard**: Manage users and system administration

## 🚨 Troubleshooting

### Common Issues

1. **"Cannot connect to MySQL"**
   - Make sure MySQL is running
   - Check your database credentials in `backend/config/database.js`
   - Verify the database exists: `CREATE DATABASE student_mental_health;`

2. **"Port 5000 already in use"**
   - Change the port in `backend/server.js` or kill the process using port 5000
   - Update the frontend API calls to use the new port

3. **"CORS errors"**
   - The backend is configured to allow requests from `http://localhost:5500`
   - Make sure you're using the correct frontend URL

4. **"Module not found" errors**
   - Run `npm install` in the backend directory
   - Make sure all dependencies are installed

### Port Configuration

- **Backend**: Runs on port 5000 by default
- **Frontend**: Runs on port 5500 by default
- **Database**: MySQL typically runs on port 3306

## 📱 Usage

1. **Register as a student** or **login** with existing credentials
2. **Track your mental health progress** and well-being
3. **Connect with your assigned psychologist** for professional support
4. **Use video calls** for remote sessions
5. **Access resources** for self-help and emergency support
6. **Monitor your progress** through the dashboard

## 🔒 Security

- Passwords are hashed using bcrypt
- JWT tokens for authentication
- CORS configured for security
- Input validation and sanitization

## 📞 Support

For technical support or questions:
- Email: support@studentmentalhealth.com
- Phone: +387 61 123 456

## 📄 License

This project is for educational purposes. Please ensure compliance with local regulations when using in production.

---

**Happy coding! 🎉** 