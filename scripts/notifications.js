// Shared Notifications System
// This script provides consistent notification functionality across all pages

let notificationSocket = null;

// Initialize notifications system
function initializeNotifications() {
    // Get currentUser from global scope or localStorage
    const globalCurrentUser = window.currentUser || JSON.parse(localStorage.getItem('currentUser'));
    if (!globalCurrentUser) {
        console.log('No current user found for notifications');
        return;
    }

    // Check if notification elements exist
    const notificationBell = document.getElementById('notificationBell');
    const notificationsPanel = document.getElementById('notificationsPanel');

    // Load initial notifications
    loadNotifications();
    
    // Setup notification listeners
    setupNotificationListeners();
    
    // Connect to WebSocket for real-time notifications
    connectToWebSocket();
}

// Connect to WebSocket for real-time notifications
function connectToWebSocket() {
    const globalCurrentUser = window.currentUser || JSON.parse(localStorage.getItem('currentUser'));
    if (!globalCurrentUser) {
        return;
    }

    // Create full name from firstName and lastName
    const fullName = `${globalCurrentUser.firstName} ${globalCurrentUser.lastName}`;

    // Connect to WebSocket server
    notificationSocket = io('http://localhost:5000');
    
    notificationSocket.on('connect', () => {
        // Join as user (student or psychologist)
        notificationSocket.emit('join', {
            userId: globalCurrentUser.id,
            userType: globalCurrentUser.role,
            name: fullName
        });
    });

    notificationSocket.on('joined', (data) => {
        // User joined successfully
        console.log('Connected to notification system as:', globalCurrentUser.role);
    });

    // Handle real-time notifications
    notificationSocket.on('notification', (notification) => {
        console.log('Received notification:', notification);
        
        // Don't show assessment notification popups on chat page
        const isChatPage = window.location.pathname.includes('chat.html');
        
        if (notification.type === 'high_risk_assessment') {
            if (!isChatPage) {
                showAssessmentNotification(notification, 'high-risk');
            }
            // Refresh notifications to show the new one
            loadNotifications();
        } else if (notification.type === 'assessment_completed') {
            if (!isChatPage) {
                showAssessmentNotification(notification, 'completed');
            }
            // Refresh notifications to show the new one
            loadNotifications();
        } else if (notification.type === 'assessment_assigned') {
            showNotification(`📋 ${notification.message}`, 'info');
            // Refresh notifications to show the new one
            loadNotifications();
        } else if (notification.type === 'appointment_scheduled') {
            showNotification(`📅 ${notification.message}`, 'info');
            loadNotifications();
        } else if (notification.type === 'appointment_reminder') {
            showNotification(`⏰ ${notification.message}`, 'info');
            loadNotifications();
        } else if (notification.type === 'message_received') {
            showNotification(`💬 ${notification.message}`, 'info');
            loadNotifications();
        } else if (notification.type === 'assessment_feedback') {
            showNotification(`📝 ${notification.message}`, 'success');
            loadNotifications();
        } else {
            // Generic notification
            showNotification(notification.message, 'info');
            loadNotifications();
        }
    });

    notificationSocket.on('disconnect', () => {
        // Psychologist disconnected
    });
    
    notificationSocket.on('connect_error', (error) => {
        // Connection error
    });

    // Store socket globally for access from other functions
    window.psychologistSocket = notificationSocket;
}

// Load notifications for the current user
async function loadNotifications() {
    try {
        const globalCurrentUser = window.currentUser || JSON.parse(localStorage.getItem('currentUser'));
        if (!globalCurrentUser) {
            console.log('No current user found');
            return;
        }

        const response = await fetch(`http://localhost:5000/api/auth/notifications/${globalCurrentUser.id}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const notifications = await response.json();
        console.log('Loaded notifications:', notifications);
        
        // Update notification count in header
        updateNotificationBadge(notifications.filter(n => !n.isRead).length);
        
        // Update notification lists
        displayNotifications(notifications);
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Update notification badge
function updateNotificationBadge(count) {
    const notificationBadge = document.getElementById('notificationBadge');
    const mobileNotificationBadge = document.getElementById('mobileNotificationBadge');
    
    if (notificationBadge) {
        if (count > 0) {
            notificationBadge.textContent = count > 99 ? '99+' : count;
            notificationBadge.style.display = 'flex';
        } else {
            notificationBadge.style.display = 'none';
        }
    }
    
    if (mobileNotificationBadge) {
        if (count > 0) {
            mobileNotificationBadge.textContent = count > 99 ? '99+' : count;
            mobileNotificationBadge.style.display = 'flex';
        } else {
            mobileNotificationBadge.style.display = 'none';
        }
    }
}

// Display notifications in panels
function displayNotifications(notifications) {
    const notificationsList = document.getElementById('notificationsList');
    const mobileNotificationsList = document.getElementById('mobileNotificationsList');
    
    if (notificationsList) {
        if (notifications.length === 0) {
            notificationsList.innerHTML = '<div class="no-notifications">No notifications</div>';
        } else {
            notificationsList.innerHTML = notifications.map(notification => {
                const notificationData = typeof notification.data === 'string' ? 
                    JSON.parse(notification.data) : notification.data;
                
                const isClickableNotification = ['assessment_completed', 'high_risk_assessment', 'assessment_assigned', 
                                               'assessment_feedback', 'appointment_scheduled', 'appointment_reminder', 
                                               'appointment_cancelled', 'message_received', 'video_call_scheduled', 
                                               'progress_update', 'resource_shared'].includes(notification.type);
                
                const clickHandler = isClickableNotification ? 
                    `onclick="handleNotificationClick('${notification.type}', ${notificationData?.assessmentId || 'null'}, ${notificationData?.appointmentId || 'null'}, ${notificationData?.messageId || 'null'})"` : '';
                
                const cursorStyle = isClickableNotification ? 'cursor: pointer;' : '';
                
                return `
                    <div class="notification-item ${!notification.isRead ? 'unread' : ''}" 
                         ${clickHandler} 
                         style="${cursorStyle}">
                        <div class="notification-icon">
                            ${getNotificationIcon(notification.type)}
                        </div>
                        <div class="notification-content">
                            <div class="notification-title">${notification.title}</div>
                            <div class="notification-message">${notification.message}</div>
                            <div class="notification-time">${new Date(notification.createdAt).toLocaleString()}</div>
                            ${isClickableNotification ? '<div class="notification-hint">Click to view details</div>' : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    if (mobileNotificationsList) {
        if (notifications.length === 0) {
            mobileNotificationsList.innerHTML = '<div class="no-notifications">No notifications</div>';
        } else {
            mobileNotificationsList.innerHTML = notifications.map(notification => {
                const notificationData = typeof notification.data === 'string' ? 
                    JSON.parse(notification.data) : notification.data;
                
                const isClickableNotification = ['assessment_completed', 'high_risk_assessment', 'assessment_assigned', 
                                               'assessment_feedback', 'appointment_scheduled', 'appointment_reminder', 
                                               'appointment_cancelled', 'message_received', 'video_call_scheduled', 
                                               'progress_update', 'resource_shared'].includes(notification.type);
                
                const clickHandler = isClickableNotification ? 
                    `onclick="handleNotificationClick('${notification.type}', ${notificationData?.assessmentId || 'null'}, ${notificationData?.appointmentId || 'null'}, ${notificationData?.messageId || 'null'})"` : '';
                
                const cursorStyle = isClickableNotification ? 'cursor: pointer;' : '';
                
                return `
                    <div class="mobile-notification-item ${!notification.isRead ? 'unread' : ''}" 
                         ${clickHandler} 
                         style="${cursorStyle}">
                        <div class="notification-icon">
                            ${getNotificationIcon(notification.type)}
                        </div>
                        <div class="notification-content">
                            <div class="notification-title">${notification.title}</div>
                            <div class="notification-message">${notification.message}</div>
                            <div class="notification-time">${new Date(notification.createdAt).toLocaleString()}</div>
                            ${isClickableNotification ? '<div class="notification-hint">Click to view details</div>' : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}

// Get notification icon based on type
function getNotificationIcon(type) {
    switch(type) {
        case 'assessment_completed':
            return '📝';
        case 'high_risk_assessment':
            return '🚨';
        case 'assessment_assigned':
            return '📋';
        case 'assessment_feedback':
            return '📊';
        case 'appointment_scheduled':
            return '📅';
        case 'appointment_reminder':
            return '⏰';
        case 'appointment_cancelled':
            return '❌';
        case 'message_received':
            return '💬';
        case 'video_call_scheduled':
            return '📹';
        case 'progress_update':
            return '📈';
        case 'resource_shared':
            return '📚';
        case 'system_announcement':
            return '📢';
        default:
            return '🔔';
    }
}

// Handle notification click
function handleNotificationClick(type, assessmentId, appointmentId, messageId) {
    if (type === 'assessment_completed' || type === 'high_risk_assessment') {
        if (assessmentId) {
            window.location.href = `review-assessment.html?id=${assessmentId}`;
        } else {
            alert('Assessment ID not found');
        }
    } else if (type === 'assessment_assigned' || type === 'assessment_feedback') {
        window.location.href = 'take-assessment.html';
    } else if (type === 'appointment_scheduled' || type === 'appointment_reminder' || type === 'appointment_cancelled') {
        window.location.href = 'appointments.html';
    } else if (type === 'message_received') {
        window.location.href = 'chat.html';
    } else if (type === 'video_call_scheduled') {
        window.location.href = 'external-video-call.html';
    } else if (type === 'progress_update') {
        window.location.href = 'progress.html';
    } else if (type === 'resource_shared') {
        window.location.href = 'resources.html';
    } else {
        // Default action - go to dashboard
        window.location.href = '#dashboard';
    }
}

// Setup notification panel listeners
function setupNotificationListeners() {
    // Desktop notification panel
    const notificationBell = document.getElementById('notificationBell');
    const notificationsPanel = document.getElementById('notificationsPanel');
    const closeNotifications = document.getElementById('closeNotifications');
    
    if (notificationBell) {
        notificationBell.addEventListener('click', function() {
            if (notificationsPanel) {
                const isVisible = notificationsPanel.style.display === 'block';
                notificationsPanel.style.display = isVisible ? 'none' : 'block';
            }
        });
    }
    
    if (closeNotifications) {
        closeNotifications.addEventListener('click', function() {
            if (notificationsPanel) {
                notificationsPanel.style.display = 'none';
            }
        });
    }
    
    // Mobile notification panel
    const mobileNotificationBell = document.getElementById('mobileNotificationBell');
    const mobileNotificationsPanel = document.getElementById('mobileNotificationsPanel');
    const closeMobileNotifications = document.getElementById('closeMobileNotifications');
    
    if (mobileNotificationBell) {
        mobileNotificationBell.addEventListener('click', function() {
            mobileNotificationsPanel.style.display = 'block';
        });
    }
    
    if (closeMobileNotifications) {
        closeMobileNotifications.addEventListener('click', function() {
            mobileNotificationsPanel.style.display = 'none';
        });
    }
    
    // Close panels when clicking outside
    document.addEventListener('click', function(event) {
        if (notificationsPanel && !notificationsPanel.contains(event.target) && !notificationBell.contains(event.target)) {
            notificationsPanel.classList.remove('show');
        }
    });
}

// Show assessment notification popup
function showAssessmentNotification(notification, type) {
    // Remove any existing assessment notification
    const existingNotification = document.querySelector('.assessment-notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const isHighRisk = type === 'high-risk';
    const icon = isHighRisk ? '🚨' : '📝';
    const title = isHighRisk ? 'High Risk Assessment' : 'Assessment Completed';
    const bgColor = isHighRisk ? '#fee' : '#efe';
    const borderColor = isHighRisk ? '#fcc' : '#cfc';
    const textColor = isHighRisk ? '#c33' : '#363';

    // Create notification element
    const notificationEl = document.createElement('div');
    notificationEl.className = 'assessment-notification';
    notificationEl.innerHTML = `
        <div class="notification-content">
            <div class="notification-header">
                <span style="font-size: 1.5rem;">${icon}</span>
                <h3>${title}</h3>
                <button class="close-btn" onclick="closeAssessmentNotification()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <p style="margin: 0.5rem 0; font-weight: 500;">${notification.message}</p>
            <div class="notification-details">
                <p><strong>Student:</strong> ${notification.data?.studentName || 'Unknown'}</p>
                <p><strong>Assessment:</strong> ${notification.data?.type || 'Unknown'}</p>
                ${notification.data?.riskLevel ? `<p><strong>Risk Level:</strong> <span class="risk-badge ${notification.data.riskLevel}">${notification.data.riskLevel.toUpperCase()}</span></p>` : ''}
            </div>
            <div class="notification-actions">
                <button class="view-assessment-btn" onclick="viewAssessmentFromNotification(${notification.data?.assessmentId})">
                    <i class="fas fa-eye"></i> View Assessment
                </button>
                <button class="review-assessment-btn" onclick="reviewAssessmentFromNotification(${notification.data?.assessmentId})">
                    <i class="fas fa-clipboard-check"></i> Review Assessment
                </button>
            </div>
        </div>
    `;

    // Add styles
    notificationEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        border: 2px solid ${borderColor};
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        padding: 1.5rem;
        z-index: 1000;
        min-width: 350px;
        max-width: 400px;
        animation: slideIn 0.3s ease;
        color: ${textColor};
    `;

    // Add animation styles if not already present
    if (!document.querySelector('#assessment-notification-styles')) {
        const style = document.createElement('style');
        style.id = 'assessment-notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            .assessment-notification .notification-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 1rem;
            }
            .assessment-notification .notification-header h3 {
                margin: 0;
                flex: 1;
                margin-left: 0.5rem;
            }
            .assessment-notification .close-btn {
                background: none;
                border: none;
                font-size: 1.2rem;
                cursor: pointer;
                color: inherit;
                padding: 0.25rem;
                border-radius: 4px;
            }
            .assessment-notification .notification-details {
                margin: 1rem 0;
                font-size: 0.9rem;
            }
            .assessment-notification .notification-details p {
                margin: 0.25rem 0;
            }
            .assessment-notification .risk-badge {
                padding: 0.25rem 0.5rem;
                border-radius: 4px;
                font-size: 0.8rem;
                font-weight: bold;
            }
            .assessment-notification .risk-badge.high {
                background: #fee;
                color: #c33;
            }
            .assessment-notification .risk-badge.medium {
                background: #fef;
                color: #636;
            }
            .assessment-notification .risk-badge.low {
                background: #efe;
                color: #363;
            }
            .assessment-notification .notification-actions {
                display: flex;
                gap: 0.5rem;
                margin-top: 1rem;
            }
            .assessment-notification .view-assessment-btn,
            .assessment-notification .review-assessment-btn {
                flex: 1;
                padding: 0.5rem 1rem;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                font-size: 0.9rem;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 0.25rem;
            }
            .assessment-notification .view-assessment-btn {
                background: #3a86ff;
                color: white;
            }
            .assessment-notification .review-assessment-btn {
                background: #27ae60;
                color: white;
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(notificationEl);

    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (notificationEl.parentNode) {
            notificationEl.remove();
        }
    }, 10000);
}

// Close assessment notification
function closeAssessmentNotification() {
    const notification = document.querySelector('.assessment-notification');
    if (notification) {
        notification.remove();
    }
}

// View assessment from notification
function viewAssessmentFromNotification(assessmentId) {
    closeAssessmentNotification();
    window.location.href = `review-assessment.html?id=${assessmentId}`;
}

// Review assessment from notification
function reviewAssessmentFromNotification(assessmentId) {
    closeAssessmentNotification();
    window.location.href = `review-assessment.html?id=${assessmentId}`;
}

// Show general notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification-toast ${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
        color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
        max-width: 300px;
        word-wrap: break-word;
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Load user information
function loadUserInfo() {
    const globalCurrentUser = window.currentUser || JSON.parse(localStorage.getItem('currentUser'));
    
    if (globalCurrentUser) {
        const userNameElement = document.getElementById('userName');
        const mobileUserNameElement = document.getElementById('mobileUserName');
        
        if (userNameElement) {
            const fullName = globalCurrentUser.firstName && globalCurrentUser.lastName ? 
                `${globalCurrentUser.firstName} ${globalCurrentUser.lastName}` : 'Student';
            userNameElement.textContent = fullName;
        }
        
        if (mobileUserNameElement) {
            const fullName = globalCurrentUser.firstName && globalCurrentUser.lastName ? 
                `${globalCurrentUser.firstName} ${globalCurrentUser.lastName}` : 'Student';
            mobileUserNameElement.textContent = fullName;
        }
    } else {
        // Try to set a fallback name
        const userNameElement = document.getElementById('userName');
        const mobileUserNameElement = document.getElementById('mobileUserName');
        
        if (userNameElement) {
            userNameElement.textContent = 'Student';
        }
        if (mobileUserNameElement) {
            mobileUserNameElement.textContent = 'Student';
        }
    }
    
    // Special handling for progress page
    if (window.location.pathname.includes('progress.html')) {
        setTimeout(() => {
            const userNameElement = document.getElementById('userName');
            const mobileUserNameElement = document.getElementById('mobileUserName');
            
            if (userNameElement && userNameElement.textContent === 'Loading...') {
                userNameElement.textContent = 'Student';
            }
            if (mobileUserNameElement && mobileUserNameElement.textContent === 'Loading...') {
                mobileUserNameElement.textContent = 'Student';
            }
        }, 1000);
    }
    
    // Setup logout functionality
    const logoutBtn = document.getElementById('logoutBtn');
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('authToken');
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }
    
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', function() {
            localStorage.removeItem('authToken');
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication first
    const authToken = localStorage.getItem('authToken');
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    // Only redirect if no user data at all, allow both students and psychologists
    if (!user || !user.id) {
        console.warn('No user data found in notifications.js');
        return;
    }
    
    // Initialize notifications system
    initializeNotifications();
    
    // Load user information
    loadUserInfo();
    
    // Also try to load user info after a short delay in case of timing issues
    setTimeout(() => {
        loadUserInfo();
    }, 100);
    
    // Try again after a longer delay for pages that might load slowly
    setTimeout(() => {
        loadUserInfo();
    }, 500);
});


