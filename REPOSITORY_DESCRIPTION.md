# 🧠 Student Mental Health Tracker

A comprehensive web-based platform designed to support student mental health through professional tracking, assessment, and therapeutic support. This full-stack application connects students with licensed psychologists for personalized mental health care and progress monitoring.

## 🌟 Overview

The Student Mental Health Tracker is a modern, responsive web application that bridges the gap between students and mental health professionals. It provides a secure, user-friendly environment for mental health assessment, progress tracking, and professional support through various communication channels.

## ✨ Key Features

### 🎯 **For Students**
- **Personal Dashboard**: Track mental health progress with visual analytics
- **Assessment System**: Complete custom mental health assessments assigned by psychologists
- **Progress Tracking**: Monitor improvement over time with detailed charts and insights
- **Professional Support**: Connect with assigned psychologists for guidance
- **Real-time Communication**: Chat system with instant messaging capabilities
- **Appointment Scheduling**: Book and manage therapy sessions
- **Resource Library**: Access self-help materials and emergency contacts
- **Video Call Integration**: Seamless integration with Google Meet, Zoom, and Microsoft Teams

### 👨‍⚕️ **For Psychologists**
- **Patient Management**: View and manage assigned students
- **Assessment Creation**: Design custom mental health assessments with multiple question types
- **Risk Assessment**: Configure risk weights and critical thresholds for questions
- **Progress Monitoring**: Track student progress with detailed analytics
- **Review System**: Evaluate completed assessments and provide clinical notes
- **Real-time Notifications**: Get instant alerts for completed assessments and urgent cases
- **Appointment Management**: Schedule and manage therapy sessions
- **Communication Tools**: Chat with students and provide ongoing support

### 🔧 **For Administrators**
- **User Management**: Create and manage student and psychologist accounts
- **System Administration**: Monitor system health and user activity
- **Data Analytics**: View system-wide statistics and insights
- **Role Management**: Assign psychologists to students and manage relationships

## 🛠️ Technical Stack

### **Backend**
- **Node.js** with Express.js framework
- **MySQL** database with Sequelize ORM
- **Socket.io** for real-time communication
- **JWT** authentication and authorization
- **bcryptjs** for password hashing
- **CORS** enabled for cross-origin requests

### **Frontend**
- **Vanilla JavaScript** (ES6+)
- **HTML5** with semantic markup
- **CSS3** with responsive design
- **WebSocket** integration for real-time features
- **Chart.js** for data visualization
- **External API** integrations (Google Meet, Zoom, Teams)

### **Database Schema**
- **Users**: Student and psychologist accounts
- **Assessments**: Mental health assessment templates
- **Questions**: Individual assessment questions with risk configurations
- **Answers**: Student responses to assessment questions
- **AssessmentReviews**: Psychologist evaluations and clinical notes
- **Appointments**: Therapy session scheduling
- **Chat**: Real-time messaging system
- **Notifications**: System alerts and updates
- **ActivityLog**: User activity tracking

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- Modern web browser

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/student-mental-health-tracker.git
   cd student-mental-health-tracker
   ```

2. **Database Setup**
   ```sql
   CREATE DATABASE student_mental_health;
   ```

3. **Backend Setup**
   ```bash
   cd backend
   npm install
   # Configure database credentials in config/database.js
   npm start
   ```

4. **Frontend Setup**
   ```bash
   # Start a local server (Python, Node.js, or Live Server)
   python -m http.server 5500
   # or
   http-server -p 5500
   ```

5. **Access the application**
   - Frontend: `http://localhost:5500`
   - Backend API: `http://localhost:5000`

## 📊 Assessment System

### Question Types
- **Scale Questions (1-5)**: With customizable labels and risk weights
- **Text Input**: Open-ended questions for detailed responses
- **Multiple Choice**: Custom options with assigned values

### Risk Assessment
- **Automatic Risk Calculation**: Based on question weights and thresholds
- **Manual Review**: Psychologist evaluation and clinical notes
- **Risk Levels**: Low, Moderate, High, Critical
- **Urgent Alerts**: Automatic notifications for high-risk responses

## 🔒 Security Features

- **Password Hashing**: bcryptjs for secure password storage
- **JWT Authentication**: Secure token-based authentication
- **CORS Protection**: Configured for specific origins
- **Input Validation**: Server-side validation and sanitization
- **Role-based Access**: Different permissions for students, psychologists, and admins
- **Data Encryption**: Sensitive data protection

## 📱 Responsive Design

- **Mobile-First**: Optimized for mobile devices
- **Cross-Platform**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean, intuitive interface design
- **Accessibility**: WCAG compliant design elements

## 🔄 Real-time Features

- **Live Chat**: Instant messaging between students and psychologists
- **Notifications**: Real-time alerts for assessments and appointments
- **Status Updates**: Online/offline status indicators
- **Progress Tracking**: Live updates on assessment completion

## 📈 Analytics & Reporting

- **Progress Charts**: Visual representation of mental health trends
- **Risk Distribution**: Analysis of risk levels over time
- **Completion Rates**: Assessment completion statistics
- **Engagement Metrics**: User activity and interaction data

## 🌐 External Integrations

- **Google Meet**: Video call integration
- **Zoom**: Professional video conferencing
- **Microsoft Teams**: Enterprise communication platform
- **Email Notifications**: Automated email alerts

## 📁 Project Structure

```
Student Mental Health Tracker/
├── backend/                 # Node.js backend server
│   ├── config/             # Database and app configuration
│   ├── models/             # Sequelize database models
│   ├── routes/             # Express.js API routes
│   └── server.js           # Main server file
├── scripts/                # Frontend JavaScript modules
├── styles/                 # CSS stylesheets
├── *.html                  # Frontend pages
└── README.md              # Documentation
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@studentmentalhealth.com or create an issue in the repository.

## 🙏 Acknowledgments

- Mental health professionals who provided domain expertise
- Open source community for various libraries and tools
- Educational institutions for testing and feedback

---

**Built with ❤️ for student mental health and well-being**
