// Appointments page functionality
let allAppointments = [];
let filteredAppointments = [];

// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadAppointments();
    setupEventListeners();
});

// Check authentication
function checkAuth() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if (!currentUser || !currentUser.id) {
        window.location.href = 'login.html';
        return;
    }
    
    if (currentUser.role !== 'student') {
        alert('Access denied. Student role required.');
        window.location.href = 'login.html';
        return;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }

    // Mobile logout button
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }

    // Load user information
    loadUserInfo();
    
    // Load notifications
    loadNotifications();
    
    // Setup notification event listeners
    setupNotificationListeners();
}

// Load user information
function loadUserInfo() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const userName = currentUser.firstName && currentUser.lastName ? 
        `${currentUser.firstName} ${currentUser.lastName}` : 
        'Student';
    
    // Update desktop user name
    const userNameElement = document.getElementById('userName');
    if (userNameElement) {
        userNameElement.textContent = userName;
    }
    
    // Update mobile user name
    const mobileUserNameElement = document.getElementById('mobileUserName');
    if (mobileUserNameElement) {
        mobileUserNameElement.textContent = userName;
    }
}

// Load notifications
async function loadNotifications() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!currentUser || !currentUser.id) {
            console.log('No current user found for notifications');
            return;
        }
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/notifications/${currentUser.id}`, {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const notifications = await response.json();
        console.log('Loaded notifications:', notifications);
        
        // Count only unread notifications
        const unreadCount = notifications.filter(n => !n.isRead).length;
        updateNotificationBadge(unreadCount);
        displayNotifications(notifications);
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Update notification badge
function updateNotificationBadge(count) {
    const badge = document.getElementById('notificationBadge');
    const mobileBadge = document.getElementById('mobileNotificationBadge');
    
    if (badge) {
        if (count > 0) {
            badge.textContent = count;
            badge.style.display = 'block';
        } else {
            badge.style.display = 'none';
        }
    }
    
    if (mobileBadge) {
        if (count > 0) {
            mobileBadge.textContent = count;
            mobileBadge.style.display = 'block';
        } else {
            mobileBadge.style.display = 'none';
        }
    }
}

// Display notifications
function displayNotifications(notifications) {
    const notificationsList = document.getElementById('notificationsList');
    const mobileNotificationsList = document.getElementById('mobileNotificationsList');
    
    if (!notifications || notifications.length === 0) {
        const noNotifications = '<div class="no-notifications">No notifications</div>';
        if (notificationsList) notificationsList.innerHTML = noNotifications;
        if (mobileNotificationsList) mobileNotificationsList.innerHTML = noNotifications;
        return;
    }

    const notificationsHTML = notifications.map(notification => {
        // Parse the data field if it's a string
        let notificationData = notification.data;
        if (typeof notificationData === 'string') {
            try {
                notificationData = JSON.parse(notificationData);
            } catch (e) {
                console.error('Error parsing notification data:', e);
                notificationData = null;
            }
        }
        
        const isAssessmentNotification = notification.type === 'assessment_completed' || notification.type === 'high_risk_assessment';
        
        return `
            <div class="notification-item ${notification.isRead ? 'read' : 'unread'}" data-id="${notification.id}" onclick="handleNotificationClick('${notification.type}', ${notificationData?.assessmentId || 'null'})">
                <div class="notification-content">
                    <h4>${notification.title}</h4>
                    <p>${notification.message}</p>
                    <small>${new Date(notification.createdAt).toLocaleString()}</small>
                    ${isAssessmentNotification ? '<div class="notification-hint">Click to view assessment</div>' : ''}
                </div>
            </div>
        `;
    }).join('');

    if (notificationsList) notificationsList.innerHTML = notificationsHTML;
    if (mobileNotificationsList) mobileNotificationsList.innerHTML = notificationsHTML;
}

// Setup notification event listeners
function setupNotificationListeners() {
    // Desktop notification bell
    const notificationBell = document.getElementById('notificationBell');
    const notificationsPanel = document.getElementById('notificationsPanel');
    const closeNotifications = document.getElementById('closeNotifications');
    
    if (notificationBell && notificationsPanel) {
        console.log('Setting up notification bell click handler');
        notificationBell.addEventListener('click', function() {
            console.log('Notification bell clicked');
            console.log('Notifications panel:', notificationsPanel);
            console.log('Current classes:', notificationsPanel.className);
            console.log('Panel display style:', notificationsPanel.style.display);
            console.log('Panel visibility:', notificationsPanel.style.visibility);
            console.log('Panel position:', notificationsPanel.style.position);
            console.log('Panel z-index:', notificationsPanel.style.zIndex);
            notificationsPanel.classList.toggle('show');
            console.log('After toggle - classes:', notificationsPanel.className);
            console.log('After toggle - display style:', notificationsPanel.style.display);
            console.log('Panel computed styles:', window.getComputedStyle(notificationsPanel));
        });
    } else {
        console.log('Notification bell or panel not found:', {
            notificationBell: !!notificationBell,
            notificationsPanel: !!notificationsPanel
        });
    }
    
    if (closeNotifications && notificationsPanel) {
        closeNotifications.addEventListener('click', function() {
            notificationsPanel.classList.remove('show');
        });
    }
    
    // Mobile notification bell
    const mobileNotificationBell = document.getElementById('mobileNotificationBell');
    const mobileNotificationsPanel = document.getElementById('mobileNotificationsPanel');
    const closeMobileNotifications = document.getElementById('closeMobileNotifications');
    
    if (mobileNotificationBell && mobileNotificationsPanel) {
        console.log('Setting up mobile notification bell click handler');
        mobileNotificationBell.addEventListener('click', function() {
            console.log('Mobile notification bell clicked');
            mobileNotificationsPanel.classList.toggle('show');
        });
    } else {
        console.log('Mobile notification bell or panel not found:', {
            mobileNotificationBell: !!mobileNotificationBell,
            mobileNotificationsPanel: !!mobileNotificationsPanel
        });
    }
    
    if (closeMobileNotifications && mobileNotificationsPanel) {
        closeMobileNotifications.addEventListener('click', function() {
            mobileNotificationsPanel.classList.remove('show');
        });
    }
}

// Handle notification clicks
function handleNotificationClick(type, assessmentId) {
    if (type === 'assessment_completed' || type === 'high_risk_assessment') {
        if (assessmentId && assessmentId !== 'null') {
            window.location.href = `review-assessment.html?id=${assessmentId}`;
        } else {
            alert('Assessment ID not found');
        }
    }
}
async function loadAppointments() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/student`, {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        allAppointments = await response.json();
        console.log('Loaded appointments:', allAppointments);
        
        updateStatistics();
        displayAppointments(allAppointments);
        
    } catch (error) {
        console.error('Error loading appointments:', error);
        showError('Failed to load appointments. Please try again.');
    }
}

// Update statistics
function updateStatistics() {
    const stats = {
        scheduled: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0
    };

    allAppointments.forEach(appointment => {
        if (stats.hasOwnProperty(appointment.status)) {
            stats[appointment.status]++;
        }
    });

    document.getElementById('scheduledCount').textContent = stats.scheduled;
    document.getElementById('confirmedCount').textContent = stats.confirmed;
    document.getElementById('completedCount').textContent = stats.completed;
    document.getElementById('cancelledCount').textContent = stats.cancelled;
}

// Display appointments
function displayAppointments(appointments) {
    const container = document.getElementById('appointmentsList');
    
    if (!appointments || appointments.length === 0) {
        container.innerHTML = `
            <div class="no-appointments">
                <i class="fas fa-calendar-times"></i>
                <h3>No appointments found</h3>
                <p>You don't have any appointments scheduled at the moment.</p>
            </div>
        `;
        return;
    }

    const appointmentsHTML = appointments.map(appointment => {
        const appointmentDate = new Date(appointment.date);
        const formattedDate = appointmentDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        const timeString = appointment.time;
        const durationText = appointment.duration === 60 ? '1 hour' : `${appointment.duration} minutes`;

        const psychologistName = appointment.psychologist ? 
            `${appointment.psychologist.firstName} ${appointment.psychologist.lastName}` : 
            'Unknown Psychologist';

        const locationText = getLocationText(appointment.location);
        const typeText = getTypeText(appointment.type);

        return `
            <div class="appointment-card ${appointment.status}">
                <div class="appointment-header">
                    <div class="appointment-info">
                        <h3>${psychologistName}</h3>
                        <div class="appointment-meta">
                            <span><i class="fas fa-calendar"></i> ${formattedDate}</span>
                            <span><i class="fas fa-clock"></i> ${timeString}</span>
                            <span><i class="fas fa-hourglass-half"></i> ${durationText}</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${locationText}</span>
                            <span><i class="fas fa-tag"></i> ${typeText}</span>
                        </div>
                    </div>
                    <div class="appointment-status ${appointment.status}">
                        ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                    </div>
                </div>
                
                ${appointment.notes ? `<div class="appointment-notes">${appointment.notes}</div>` : ''}
                
                ${appointment.meetingLink ? `
                    <div class="meeting-link-section">
                        <div class="meeting-link-info">
                            <i class="fas fa-video"></i>
                            <span>Google Meet Link Available</span>
                        </div>
                        <a href="${appointment.meetingLink}" target="_blank" class="meeting-link-btn">
                            <i class="fas fa-external-link-alt"></i>
                            Join Meeting
                        </a>
                    </div>
                ` : ''}
                
                <div class="appointment-actions">
                    ${getActionButtons(appointment)}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = appointmentsHTML;
}

// Get location text
function getLocationText(location) {
    const locationMap = {
        'video_call': 'Video Call',
        'in_person': 'In Person',
        'phone_call': 'Phone Call'
    };
    return locationMap[location] || location;
}

// Get type text
function getTypeText(type) {
    const typeMap = {
        'initial': 'Initial Consultation',
        'follow_up': 'Follow-up Session',
        'assessment_review': 'Assessment Review',
        'crisis_intervention': 'Crisis Intervention',
        'therapy': 'Therapy Session',
        'other': 'Other'
    };
    return typeMap[type] || type;
}

// Get action buttons based on appointment status (for students)
function getActionButtons(appointment) {
    const buttons = [];

    if (appointment.status === 'scheduled') {
        buttons.push(`
            <button class="btn btn-success btn-sm" onclick="confirmAppointment(${appointment.id})">
                <i class="fas fa-check"></i> Confirm
            </button>
        `);
    }

    if (appointment.status === 'scheduled' || appointment.status === 'confirmed') {
        buttons.push(`
            <button class="btn btn-danger btn-sm" onclick="cancelAppointment(${appointment.id})">
                <i class="fas fa-times"></i> Cancel
            </button>
        `);
    }

    if (appointment.location === 'video_call' && (appointment.status === 'confirmed' || appointment.status === 'scheduled')) {
        buttons.push(`
            <button class="btn btn-primary btn-sm" onclick="joinVideoCall(${appointment.id})">
                <i class="fas fa-video"></i> Join Call
            </button>
        `);
    }

    return buttons.join('');
}

// Confirm appointment (student)
async function confirmAppointment(appointmentId) {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/confirm`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        showSuccess('Appointment confirmed successfully');
        loadAppointments(); // Refresh the list
        
    } catch (error) {
        console.error('Error confirming appointment:', error);
        showError('Failed to confirm appointment. Please try again.');
    }
}

// Cancel appointment
async function cancelAppointment(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
        return;
    }

    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/cancel`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason: 'Cancelled by student' })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        showSuccess('Appointment cancelled successfully');
        loadAppointments(); // Refresh the list
        
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        showError('Failed to cancel appointment. Please try again.');
    }
}

// Join video call (student)
function joinVideoCall(appointmentId) {
    // For now, redirect to the video call page
    // In a real implementation, this would generate a meeting link or join an existing call
    window.location.href = `external-video-call.html?appointmentId=${appointmentId}`;
}

// Filter appointments
function filterAppointments() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    const searchFilter = document.getElementById('searchFilter').value.toLowerCase();

    filteredAppointments = allAppointments.filter(appointment => {
        // Status filter
        if (statusFilter && appointment.status !== statusFilter) {
            return false;
        }

        // Date filter
        if (dateFilter && appointment.date !== dateFilter) {
            return false;
        }

        // Search filter
        if (searchFilter) {
            const psychologistName = appointment.psychologist ? 
                `${appointment.psychologist.firstName} ${appointment.psychologist.lastName}`.toLowerCase() : 
                '';
            if (!psychologistName.includes(searchFilter)) {
                return false;
            }
        }

        return true;
    });

    displayAppointments(filteredAppointments);
}

// Refresh appointments
function refreshAppointments() {
    loadAppointments();
}

// Show success message
function showSuccess(message) {
    showNotification(message, 'success');
}

// Show error message
function showError(message) {
    showNotification(message, 'error');
}

// Show notification
function showNotification(message, type) {
    // Remove any existing notification
    const existingNotification = document.querySelector('.notification-toast');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = 'notification-toast';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
            <span>${message}</span>
        </div>
    `;

    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#d4edda' : '#f8d7da'};
        color: ${type === 'success' ? '#155724' : '#721c24'};
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10001;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 600;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}
