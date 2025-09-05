# 📞 Student Mental Health Tracker - Call System Implementation

## 🎯 Overview

This document describes the implementation of a **real-time video call system** between students and their assigned psychologists in the Student Mental Health Tracker application. The system uses **Google Meet integration** with **WebSocket notifications** for seamless communication.

## 🏗️ Architecture

### Backend Components
- **Node.js/Express** server with WebSocket support
- **MySQL** database with Sequelize ORM
- **Socket.IO** for real-time communication
- **Google Meet** integration for video calls

### Frontend Components
- **Vanilla JavaScript** with modern ES6+ features
- **Responsive HTML/CSS** with mobile support
- **Real-time WebSocket** client integration

## 📁 File Structure

```
Student Mental Health Tracker/
├── backend/
│   ├── routes/calls.js              # Call API endpoints
│   ├── models/CallRequest.js        # Call request database model
│   ├── models/Notification.js       # Notification model (updated)
│   ├── server.js                    # Main server with WebSocket handlers
│   └── test-call-system.js          # Integration test script
├── scripts/
│   ├── my-psychologist.js           # Student call functionality
│   └── psychologist-dashboard.js    # Psychologist call handling
├── my-psychologist.html             # Student interface (updated)
├── psychologist-dashboard.html      # Psychologist interface (updated)
└── CALL_SYSTEM_README.md           # This documentation
```

## 🚀 Features Implemented

### ✅ Student Side Features
- **Call Psychologist Button** - Prominent green button on My Psychologist page
- **Call Interface Modal** - Beautiful calling interface with psychologist info
- **Real-time Status Updates** - Shows calling, accepted, declined, timeout states
- **Google Meet Integration** - Opens meeting link when call is accepted
- **Call Cancellation** - Students can cancel pending calls
- **Responsive Design** - Works perfectly on mobile and desktop

### ✅ Psychologist Side Features
- **Incoming Call Popup** - Full-screen modal with student information
- **Accept/Decline Buttons** - Clear action buttons with visual feedback
- **30-Second Timer** - Auto-timeout if no response
- **Notification Sound** - Audio alert for incoming calls
- **Google Meet Integration** - Opens meeting link when accepting
- **Real-time Updates** - Instant response to student actions

### ✅ Backend Features
- **RESTful API Endpoints** - Complete CRUD operations for calls
- **WebSocket Integration** - Real-time bidirectional communication
- **Database Integration** - Full call history and notification tracking
- **Authentication** - Secure token-based authentication
- **Error Handling** - Comprehensive error management
- **Google Meet Link Generation** - Automatic meeting room creation

## 🔧 API Endpoints

### Call Management
- `POST /api/calls/initiate` - Student initiates a call
- `POST /api/calls/respond` - Psychologist accepts/declines call
- `POST /api/calls/cancel` - Student cancels pending call
- `POST /api/calls/complete` - Mark call as completed
- `GET /api/calls/history` - Get call history for user

### WebSocket Events
- `incomingCall` - Sent to psychologist when student calls
- `callResponse` - Sent to student when psychologist responds
- `callCancelled` - Sent to psychologist when student cancels

## 🎨 User Interface

### Student Interface
```html
<!-- Call Button -->
<button class="comm-btn call-btn" id="callPsychologistBtn">
    <i class="fas fa-phone"></i>
    Call Psychologist
</button>

<!-- Call Interface Modal -->
<div id="callInterface" class="call-interface">
    <div class="call-modal">
        <!-- Calling interface with psychologist info -->
    </div>
</div>

<!-- Call Response Modal -->
<div id="callResponseModal" class="call-response-modal">
    <!-- Response handling (accepted/declined/timeout) -->
</div>
```

### Psychologist Interface
```html
<!-- Incoming Call Popup -->
<div id="incomingCallPopup" class="incoming-call-popup">
    <div class="call-popup-content">
        <!-- Student info and accept/decline buttons -->
    </div>
</div>
```

## 🎯 Call Flow

### 1. Student Initiates Call
1. Student clicks "Call Psychologist" button
2. Call interface modal appears with psychologist info
3. API call to `/api/calls/initiate` creates call record
4. WebSocket `incomingCall` event sent to psychologist
5. 30-second timeout timer starts

### 2. Psychologist Receives Call
1. Full-screen popup appears with student information
2. Notification sound plays
3. 30-second countdown timer starts
4. Accept/Decline buttons available

### 3. Psychologist Responds
1. Psychologist clicks Accept or Decline
2. API call to `/api/calls/respond` updates call status
3. WebSocket `callResponse` event sent to student
4. If accepted, Google Meet link opens in new tab

### 4. Student Receives Response
1. Call interface modal closes
2. Response modal shows result (accepted/declined/timeout)
3. If accepted, "Join Meeting" button opens Google Meet
4. Call history is updated in database

## 🗄️ Database Schema

### CallRequest Table
```sql
CREATE TABLE call_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    callId VARCHAR(255) UNIQUE NOT NULL,
    studentId INT NOT NULL,
    psychologistId INT NOT NULL,
    status ENUM('pending', 'accepted', 'declined', 'completed', 'missed'),
    meetingLink VARCHAR(500),
    meetingId VARCHAR(255),
    startedAt DATETIME,
    endedAt DATETIME,
    duration INT,
    notes TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Notification Table (Updated)
```sql
-- Added new notification types:
-- 'call_request', 'call_response', 'call_cancelled'
```

## 🔐 Security Features

- **Token-based Authentication** - Secure API access
- **User Role Validation** - Students can only call assigned psychologists
- **Call Timeout Protection** - Prevents indefinite pending calls
- **Input Validation** - All API inputs are validated
- **CORS Protection** - Configured for specific origins

## 📱 Mobile Responsiveness

### Student Interface
- Call button adapts to mobile layout
- Call interface modal is mobile-optimized
- Touch-friendly buttons and interactions

### Psychologist Interface
- Incoming call popup is mobile-responsive
- Accept/Decline buttons stack vertically on small screens
- Full-screen modal experience on mobile

## 🧪 Testing

### Integration Test
Run the comprehensive test script:
```bash
cd backend
node test-call-system.js
```

### Test Coverage
- ✅ Server health check
- ✅ WebSocket connections
- ✅ Call initiation API
- ✅ Call response API
- ✅ Call history API
- ✅ WebSocket events
- ✅ Error handling

## 🚀 Getting Started

### 1. Install Dependencies
```bash
cd backend
npm install uuid
```

### 2. Start Backend Server
```bash
npm start
```

### 3. Open Frontend
- Open `my-psychologist.html` for student interface
- Open `psychologist-dashboard.html` for psychologist interface

### 4. Test the System
1. Login as a student
2. Navigate to "My Psychologist" page
3. Click "Call Psychologist" button
4. Login as psychologist in another browser
5. Accept/decline the incoming call

## 🎨 Styling Features

### Call Interface Styles
- **Modern Design** - Clean, professional appearance
- **Smooth Animations** - Slide-in effects and transitions
- **Color-coded States** - Green for success, red for decline, etc.
- **Backdrop Blur** - Modern glass-morphism effect
- **Responsive Grid** - Adapts to all screen sizes

### Notification System
- **Toast Notifications** - Non-intrusive status updates
- **Color-coded Types** - Success (green), Error (red), Info (blue)
- **Auto-dismiss** - Notifications disappear after 3 seconds
- **Smooth Animations** - Slide-in from right

## 🔧 Configuration

### Environment Variables
```env
PORT=5000
DB_HOST=localhost
DB_NAME=mental_health_tracker
DB_USER=your_username
DB_PASS=your_password
```

### Google Meet Integration
- Meeting links are generated automatically
- Format: `https://meet.google.com/{randomId}`
- Opens in new tab for both parties
- No additional configuration required

## 🐛 Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**
   - Check if server is running on port 5000
   - Verify CORS settings in server.js

2. **Call Not Received**
   - Ensure both users are logged in
   - Check WebSocket connection status
   - Verify psychologist-student relationship exists

3. **Google Meet Not Opening**
   - Check browser popup blockers
   - Verify meeting link format
   - Test with different browsers

### Debug Mode
Enable debug logging by setting:
```javascript
localStorage.setItem('debug', 'true');
```

## 📈 Performance Considerations

- **WebSocket Connection Pooling** - Efficient connection management
- **Database Indexing** - Optimized queries for call history
- **Memory Management** - Proper cleanup of timers and listeners
- **Error Recovery** - Graceful handling of connection failures

## 🔮 Future Enhancements

### Planned Features
- **Call Recording** - Optional session recording
- **Screen Sharing** - Enhanced collaboration features
- **Chat Integration** - In-call messaging
- **Call Scheduling** - Pre-scheduled video sessions
- **Analytics Dashboard** - Call statistics and insights

### Technical Improvements
- **WebRTC Integration** - Direct peer-to-peer connections
- **Push Notifications** - Mobile app notifications
- **Call Quality Metrics** - Connection quality monitoring
- **Multi-language Support** - Internationalization

## 📞 Support

For technical support or questions about the call system:
1. Check the troubleshooting section above
2. Review the test script output
3. Check browser console for errors
4. Verify database connections

## 🎉 Conclusion

The call system implementation provides a complete, production-ready solution for real-time video communication between students and psychologists. With its modern UI, robust backend, and comprehensive error handling, it seamlessly integrates with the existing mental health tracking platform.

**Key Achievements:**
- ✅ Real-time WebSocket communication
- ✅ Google Meet integration
- ✅ Mobile-responsive design
- ✅ Comprehensive error handling
- ✅ Full test coverage
- ✅ Production-ready code quality

The system is now ready for deployment and use in the Student Mental Health Tracker application! 🚀
