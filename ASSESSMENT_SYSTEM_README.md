# Mental Health Assessment System

A comprehensive mental health assessment system for the Student Mental Health Tracker web application. This system allows psychologists to create custom assessments for their students and enables students to complete these assessments with real-time risk level monitoring.

## Features

### 🧠 Assessment Creation (Psychologist Side)
- **Patient Selection**: Choose students from assigned patient list
- **Custom Questions**: Create assessments with multiple question types:
  - **Scale Questions (1-5)**: With customizable labels and risk weights
  - **Text Input**: Open-ended questions for detailed responses
  - **Multiple Choice**: Custom options with assigned values
- **Risk Assessment**: Configure risk weights and critical thresholds for each question
- **Assessment Management**: Save as drafts, set due dates, mark as urgent

### 📝 Student Assessment Taking
- **Pending Assessments**: View all assigned assessments with due dates
- **Interactive Interface**: User-friendly question navigation with progress tracking
- **Answer Validation**: Ensures all required questions are completed
- **Progress Tracking**: Visual progress bar and question counter

### 🔍 Review & Rating System (Psychologist Side)
- **Risk Level Assessment**: Automatic calculation based on student responses
- **Clinical Notes**: Add detailed observations and recommendations
- **Action Planning**: Set required actions and deadlines
- **Risk Alerts**: Immediate notifications for concerning responses

### 📊 Database Models

#### Assessment
- Basic assessment information (title, description, status)
- Student and psychologist relationships
- Due dates and completion tracking
- Risk level and urgency flags

#### Question
- Multiple question types (scale, text, multiple choice)
- Risk weights and critical thresholds
- Custom scale labels and options
- Question ordering and requirements

#### Answer
- Student responses to questions
- Risk score calculations
- Answer timestamps and flags

#### AssessmentReview
- Psychologist review and ratings
- Clinical notes and action plans
- Follow-up scheduling
- Risk level assessments

## API Endpoints

### Psychologist Routes
- `GET /api/assessments/patients` - Get assigned patients
- `POST /api/assessments/create` - Create new assessment
- `GET /api/assessments/created` - View created assessments
- `GET /api/assessments/:id` - Get assessment details
- `POST /api/assessments/:id/review` - Review completed assessment

### Student Routes
- `GET /api/assessments/student/pending` - Get pending assessments
- `POST /api/assessments/:id/submit` - Submit completed assessment
- `GET /api/assessments/student/history` - View assessment history

### General Routes
- `GET /api/assessments/:id` - Get assessment details (role-based access)
- `GET /api/assessments/:id/answers` - Get assessment answers for review

## Frontend Pages

### Create Assessment (`create-assessment.html`)
- Dynamic question builder
- Question type selection
- Risk weight configuration
- Patient assignment

### Take Assessment (`take-assessment.html`)
- Interactive question interface
- Progress tracking
- Answer validation
- Submission handling

### Review Assessment (`review-assessment.html`)
- Student response review
- Risk level assessment
- Clinical notes entry
- Action planning

## Security Features

- **JWT Authentication**: Secure API access
- **Role-Based Access**: Psychologists can only access their assessments
- **Data Validation**: Input sanitization and validation
- **Secure Storage**: Encrypted sensitive data

## Risk Assessment Algorithm

The system automatically calculates risk scores based on:

1. **Question Weights**: Each question has a configurable risk weight (1-5)
2. **Response Values**: Scale responses (1-5) contribute to risk calculation
3. **Critical Thresholds**: Responses above threshold trigger alerts
4. **Overall Score**: Normalized percentage (0-100) for easy interpretation

### Risk Level Classification
- **Low (0-39%)**: Minimal risk, routine monitoring
- **Moderate (40-59%)**: Some concern, regular check-ins
- **High (60-79%)**: Significant risk, immediate attention
- **Critical (80-100%)**: Emergency level, immediate intervention

## Setup Instructions

### 1. Database Setup
```bash
cd backend
node create-assessment-tables.js
```

### 2. Sample Data (Optional)
```bash
cd backend
node add-sample-assessment.js
```

### 3. Start Backend
```bash
cd backend
npm start
```

### 4. Access Frontend
Open the HTML files in your browser or serve them with a local server.

## Usage Examples

### Creating an Assessment
1. Psychologist logs in and navigates to "Create Assessment"
2. Selects a student from their patient list
3. Adds assessment title and description
4. Creates questions with appropriate risk weights
5. Sets due date and saves assessment

### Taking an Assessment
1. Student receives notification of new assessment
2. Navigates to assessment page
3. Answers questions with progress tracking
4. Submits completed assessment

### Reviewing an Assessment
1. Psychologist receives notification of completed assessment
2. Reviews student responses and calculated risk score
3. Assigns overall risk level and clinical notes
4. Plans required actions and follow-ups

## File Structure

```
├── backend/
│   ├── models/
│   │   ├── Assessment.js
│   │   ├── Question.js
│   │   ├── Answer.js
│   │   └── AssessmentReview.js
│   ├── routes/
│   │   └── assessments.js
│   ├── config/
│   │   └── associations.js
│   └── create-assessment-tables.js
├── create-assessment.html
├── take-assessment.html
├── review-assessment.html
├── scripts/
│   ├── create-assessment.js
│   ├── take-assessment.js
│   └── review-assessment.js
└── ASSESSMENT_SYSTEM_README.md
```

## Dependencies

- **Backend**: Express.js, Sequelize, MySQL, JWT
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Database**: MySQL with JSON support for flexible data

## Future Enhancements

- **Assessment Templates**: Pre-built assessment types
- **Trend Analysis**: Historical assessment comparison
- **Automated Alerts**: Email/SMS notifications for critical cases
- **Mobile App**: Native mobile application
- **Integration**: Connect with external mental health services
- **Analytics Dashboard**: Comprehensive reporting and insights

## Support

For technical support or questions about the assessment system, please refer to the main project documentation or contact the development team.

---

**Note**: This system is designed for educational and clinical use. Always ensure proper training and compliance with relevant healthcare regulations when implementing mental health assessment tools.

