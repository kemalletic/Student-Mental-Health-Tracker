// User Profile Management Script
let currentUser = null;
let originalProfileData = null;
let isEditMode = false;

// DOM Elements
let editProfileBtn = null;
let saveProfileBtn = null;
let cancelEditBtn = null;
let messageDiv = null;

// Profile form elements
let personalInfoForm = null;
let academicInfoForm = null;
let emergencyContactForm = null;
let mentalHealthForm = null;

// Student-specific elements
let mentalHealthSection = null;
let psychologistCard = null;
let studentQuickActions = null;

// Initialize the profile page
document.addEventListener('DOMContentLoaded', function() {
    console.log('User Profile page loaded');
    
    // Initialize DOM elements
    initializeDOMElements();
    
    // Check authentication
    checkAuthentication();
    
    // Load user profile data
    loadUserProfile();
    
    // Set up event listeners
    setupEventListeners();
    
    // Load user info and notifications for navbar
    loadUserInfo();
    loadNotifications();
    setupNotificationListeners();
});

// Initialize DOM elements
function initializeDOMElements() {
    // Initialize button elements
    editProfileBtn = document.getElementById('editProfileBtn');
    saveProfileBtn = document.getElementById('saveProfileBtn');
    cancelEditBtn = document.getElementById('cancelEditBtn');
    messageDiv = document.getElementById('message');
    
    // Initialize form elements
    personalInfoForm = document.getElementById('personalInfoForm');
    academicInfoForm = document.getElementById('academicInfoForm');
    emergencyContactForm = document.getElementById('emergencyContactForm');
    mentalHealthForm = document.getElementById('mentalHealthForm');
    
    // Initialize student-specific elements
    mentalHealthSection = document.getElementById('mentalHealthSection');
    studentQuickActions = document.getElementById('studentQuickActions');
    
    console.log('DOM elements initialized:', {
        editProfileBtn: !!editProfileBtn,
        saveProfileBtn: !!saveProfileBtn,
        cancelEditBtn: !!cancelEditBtn,
        messageDiv: !!messageDiv,
        mentalHealthSection: !!mentalHealthSection,
        studentQuickActions: !!studentQuickActions
    });
    
    // Check if all required elements exist
    const requiredElements = [
        'firstName', 'lastName', 'email', 'phone', 'dateOfBirth', 'gender',
        'institution', 'studentId', 'fieldOfStudy', 'yearLevel',
        'emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelationship'
    ];
    
    const missingElements = requiredElements.filter(id => !document.getElementById(id));
    if (missingElements.length > 0) {
        console.warn('Missing required elements:', missingElements);
    }
}

// Check if user is authenticated
function checkAuthentication() {
    const storedUser = localStorage.getItem('currentUser');
    console.log('Stored user data:', storedUser);
    
    if (!storedUser) {
        showMessage('Please log in to access your profile', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
    
    try {
        currentUser = JSON.parse(storedUser);
        console.log('Current user parsed:', currentUser);
        console.log('User role:', currentUser.role);
    } catch (error) {
        console.error('Error parsing user data:', error);
        showMessage('Error loading user data', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    }
}

// Load user profile data
async function loadUserProfile() {
    try {
        showMessage('Loading profile data...', 'info');
        
        // Use current user data from localStorage as fallback
        if (!currentUser) {
            console.log('No current user, creating default profile');
            createDefaultProfile();
            return;
        }
        
        // Try to fetch from backend first
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                }
            });
            
            if (response.ok) {
                const profileData = await response.json();
                console.log('Profile data loaded from backend:', profileData);
                displayProfileData(profileData);
                originalProfileData = { ...profileData };
                hideMessage();
                return;
            } else if (response.status === 404) {
                // Profile not found, create default profile
                console.log('Profile not found in backend, creating default profile');
                createDefaultProfile();
                return;
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
        } catch (backendError) {
            console.log('Backend error, falling back to localStorage:', backendError.message);
            // Fall back to localStorage
            loadProfileFromLocalStorage();
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        showMessage('Error loading profile data', 'error');
        // Create default profile as last resort
        createDefaultProfile();
    }
}

// Create default profile for new users
function createDefaultProfile() {
    const defaultProfile = {
        id: currentUser.id,
        firstName: currentUser.firstName || '',
        lastName: currentUser.lastName || '',
        email: currentUser.email || '',
        phone: '',
        dateOfBirth: '',
        gender: '',
        institution: '',
        studentId: '',
        fieldOfStudy: '',
        yearLevel: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        emergencyContactRelationship: '',
        // Student-specific fields
        communicationStyle: '',
        sessionFrequency: '',
        preferredTime: '',
        specialAccommodations: '',
        role: currentUser.role,
        createdAt: new Date().toISOString()
    };
    
    displayProfileData(defaultProfile);
    originalProfileData = { ...defaultProfile };
    hideMessage();
}

// Load profile from localStorage (fallback)
function loadProfileFromLocalStorage() {
    const storedProfile = localStorage.getItem('userProfile');
    if (storedProfile) {
        try {
            const profileData = JSON.parse(storedProfile);
            displayProfileData(profileData);
            originalProfileData = { ...profileData };
            hideMessage();
        } catch (error) {
            console.error('Error parsing stored profile:', error);
            createDefaultProfile();
        }
    } else {
        createDefaultProfile();
    }
}

// Display profile data in the form
function displayProfileData(profileData) {
    console.log('Displaying profile data:', profileData);
    
    // Personal Information
    document.getElementById('firstName').value = profileData.firstName || '';
    document.getElementById('lastName').value = profileData.lastName || '';
    document.getElementById('email').value = profileData.email || '';
    document.getElementById('phone').value = profileData.phone || '';
    document.getElementById('dateOfBirth').value = profileData.dateOfBirth || '';
    document.getElementById('gender').value = profileData.gender || '';
    
    // Academic Information
    document.getElementById('institution').value = profileData.institution || '';
    document.getElementById('studentId').value = profileData.studentId || '';
    document.getElementById('fieldOfStudy').value = profileData.fieldOfStudy || '';
    document.getElementById('yearLevel').value = profileData.yearLevel || '';
    
    // Emergency Contact
    document.getElementById('emergencyContactName').value = profileData.emergencyContactName || '';
    document.getElementById('emergencyContactPhone').value = profileData.emergencyContactPhone || '';
    document.getElementById('emergencyContactRelationship').value = profileData.emergencyContactRelationship || '';
    
    // Student-specific fields
    const communicationStyleEl = document.getElementById('communicationStyle');
    const sessionFrequencyEl = document.getElementById('sessionFrequency');
    const preferredTimeEl = document.getElementById('preferredTime');
    const specialAccommodationsEl = document.getElementById('specialAccommodations');
    
    if (communicationStyleEl) {
        communicationStyleEl.value = profileData.communicationStyle || '';
    }
    if (sessionFrequencyEl) {
        sessionFrequencyEl.value = profileData.sessionFrequency || '';
    }
    if (preferredTimeEl) {
        preferredTimeEl.value = profileData.preferredTime || '';
    }
    if (specialAccommodationsEl) {
        specialAccommodationsEl.value = profileData.specialAccommodations || '';
    }
    
    
    // Update stats
    updateProfileStats(profileData);
    
    // Show/hide student-specific sections
    console.log('About to show student sections for role:', profileData.role);
    showStudentSpecificSections(profileData.role);
    
    // Set form fields to read-only initially
    setFormReadOnly(true);
}

// Update profile avatar
function updateAvatar(firstName, lastName) {
    if (firstName && lastName) {
        const initials = (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
        profileAvatar.innerHTML = `<span style="font-size: 2.5rem;">${initials}</span>`;
    } else {
        profileAvatar.innerHTML = '<i class="fas fa-user"></i>';
    }
}

// Update profile statistics
function updateProfileStats(profileData) {
    // Profile stats will be updated when psychologist is assigned
    // Currently no stats to display
}

// Show/hide student-specific sections based on user role
function showStudentSpecificSections(userRole) {
    console.log('Showing student sections for role:', userRole);
    
    if (userRole === 'student') {
        if (mentalHealthSection) {
            mentalHealthSection.style.display = 'block';
            console.log('Mental health section shown');
        }
        if (studentQuickActions) {
            studentQuickActions.style.display = 'block';
            console.log('Quick actions shown');
        }
    } else {
        if (mentalHealthSection) {
            mentalHealthSection.style.display = 'none';
        }
        if (studentQuickActions) {
            studentQuickActions.style.display = 'none';
        }
    }
}

// Set form fields to read-only or editable
function setFormReadOnly(readOnly) {
    const formInputs = document.querySelectorAll('.form-input, .form-select, .form-textarea');
    formInputs.forEach(input => {
        input.disabled = readOnly;
    });
    
    // Update button visibility
    editProfileBtn.style.display = readOnly ? 'block' : 'none';
    saveProfileBtn.style.display = readOnly ? 'none' : 'block';
    cancelEditBtn.style.display = readOnly ? 'none' : 'block';
}

// Setup event listeners
function setupEventListeners() {
    // Edit Profile Button
    editProfileBtn.addEventListener('click', function() {
        enterEditMode();
    });
    
    // Save Profile Button
    saveProfileBtn.addEventListener('click', function() {
        saveProfileChanges();
    });
    
    // Cancel Edit Button
    cancelEditBtn.addEventListener('click', function() {
        cancelEdit();
    });
    
}

// Enter edit mode
function enterEditMode() {
    isEditMode = true;
    setFormReadOnly(false);
    showMessage('Edit mode enabled. Make your changes and click Save.', 'info');
}

// Cancel edit mode
function cancelEdit() {
    isEditMode = false;
    
    // Restore original data
    if (originalProfileData) {
        displayProfileData(originalProfileData);
    }
    
    setFormReadOnly(true);
    hideMessage();
    showMessage('Changes cancelled', 'info');
}

// Save profile changes
async function saveProfileChanges() {
    try {
        // Collect form data
        const profileData = collectFormData();
        
        // Validate required fields
        if (!profileData.firstName || !profileData.lastName || !profileData.email) {
            showMessage('Please fill in all required fields (First Name, Last Name, Email)', 'error');
            return;
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(profileData.email)) {
            showMessage('Please enter a valid email address', 'error');
            return;
        }
        
        showMessage('Saving profile changes...', 'info');
        
        // Try to save to backend first
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(profileData)
            });
            
            if (response.ok) {
                const updatedProfile = await response.json();
                console.log('Profile updated successfully in backend:', updatedProfile);
                
                // Update local storage
                localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
                
                // Update current user data
                currentUser.firstName = updatedProfile.firstName;
                currentUser.lastName = updatedProfile.lastName;
                currentUser.email = updatedProfile.email;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                
                // Update original data
                originalProfileData = { ...updatedProfile };
                
                // Exit edit mode
                isEditMode = false;
                setFormReadOnly(true);
                
                showMessage('Profile updated successfully!', 'success');
                
                // Update avatar and stats
                updateAvatar(updatedProfile.firstName, updatedProfile.lastName);
                updateProfileStats(updatedProfile);
                
                return;
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
        } catch (backendError) {
            console.log('Backend save failed, saving to localStorage:', backendError.message);
            // Fall back to localStorage only
            saveProfileToLocalStorage(profileData);
        }
    } catch (error) {
        console.error('Error saving profile:', error);
        showMessage('Error saving profile changes', 'error');
    }
}

// Save profile to localStorage (fallback)
function saveProfileToLocalStorage(profileData) {
    try {
        localStorage.setItem('userProfile', JSON.stringify(profileData));
        
        // Update current user data
        currentUser.firstName = profileData.firstName;
        currentUser.lastName = profileData.lastName;
        currentUser.email = profileData.email;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // Update original data
        originalProfileData = { ...profileData };
        
        // Exit edit mode
        isEditMode = false;
        setFormReadOnly(true);
        
        showMessage('Profile saved to local storage successfully!', 'success');
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        showMessage('Error saving profile changes', 'error');
    }
}

// Collect form data
function collectFormData() {
    const formData = {
        id: currentUser.id,
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        dateOfBirth: document.getElementById('dateOfBirth').value,
        gender: document.getElementById('gender').value,
        institution: document.getElementById('institution').value.trim(),
        studentId: document.getElementById('studentId').value.trim(),
        fieldOfStudy: document.getElementById('fieldOfStudy').value.trim(),
        yearLevel: document.getElementById('yearLevel').value,
        emergencyContactName: document.getElementById('emergencyContactName').value.trim(),
        emergencyContactPhone: document.getElementById('emergencyContactPhone').value.trim(),
        emergencyContactRelationship: document.getElementById('emergencyContactRelationship').value.trim(),
        role: currentUser.role,
        updatedAt: new Date().toISOString()
    };
    
    // Add student-specific fields if user is a student
    if (currentUser.role === 'student') {
        const communicationStyleEl = document.getElementById('communicationStyle');
        const sessionFrequencyEl = document.getElementById('sessionFrequency');
        const preferredTimeEl = document.getElementById('preferredTime');
        const specialAccommodationsEl = document.getElementById('specialAccommodations');
        
        if (communicationStyleEl) {
            formData.communicationStyle = communicationStyleEl.value;
        }
        if (sessionFrequencyEl) {
            formData.sessionFrequency = sessionFrequencyEl.value;
        }
        if (preferredTimeEl) {
            formData.preferredTime = preferredTimeEl.value;
        }
        if (specialAccommodationsEl) {
            formData.specialAccommodations = specialAccommodationsEl.value.trim();
        }
    }
    
    return formData;
}


// Navigate to appropriate dashboard
function goToDashboard() {
    if (currentUser && currentUser.role === 'psychologist') {
        window.location.href = 'psychologist-dashboard.html';
    } else {
        window.location.href = 'student-dashboard.html';
    }
}

// Show message
function showMessage(message, type = 'info') {
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    
    // Auto-hide info messages after 3 seconds
    if (type === 'info') {
        setTimeout(() => {
            hideMessage();
        }, 3000);
    }
}

// Hide message
function hideMessage() {
    messageDiv.style.display = 'none';
}

// Logout functionality
document.addEventListener('DOMContentLoaded', function() {
    const logoutBtn = document.getElementById('logoutBtn');
    const mobileLogoutBtn = document.getElementById('mobileSidebarLogoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            localStorage.removeItem('userProfile');
            window.location.href = 'login.html';
        });
    }
    
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            localStorage.removeItem('userProfile');
            window.location.href = 'login.html';
        });
    }
});

// Export functions for global access
window.goToDashboard = goToDashboard;


// Student Quick Action Functions
window.takeAssessment = function() {
    if (currentUser && currentUser.role === 'student') {
        window.location.href = 'student-dashboard.html';
    } else {
        showMessage('This feature is only available for students', 'error');
    }
};

window.scheduleSession = function() {
    if (currentUser && currentUser.role === 'student') {
        showMessage('Session scheduling feature coming soon!', 'info');
    } else {
        showMessage('This feature is only available for students', 'error');
    }
};

window.viewProgress = function() {
    if (currentUser && currentUser.role === 'student') {
        showMessage('Progress tracking feature coming soon!', 'info');
    } else {
        showMessage('This feature is only available for students', 'error');
    }
};

window.contactPsychologist = function() {
    if (currentUser && currentUser.role === 'student') {
        // Navigate to chat page
        window.location.href = 'chat.html';
    } else {
        showMessage('This feature is only available for students', 'error');
    }
};

// Navbar integration functions
function loadUserInfo() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const userName = currentUser.firstName && currentUser.lastName ? 
        `${currentUser.firstName} ${currentUser.lastName}` : 
        'User';
    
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
        const token = localStorage.getItem('authToken');
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!currentUser || !currentUser.id) {
            console.log('No current user found for notifications');
            return;
        }
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/notifications/${currentUser.id}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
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
        console.log('Setting up user profile notification bell click handler');
        notificationBell.addEventListener('click', function() {
            console.log('User profile notification bell clicked');
            console.log('Notifications panel:', notificationsPanel);
            console.log('Current classes:', notificationsPanel.className);
            notificationsPanel.classList.toggle('show');
            console.log('After toggle - classes:', notificationsPanel.className);
        });
    } else {
        console.log('User profile notification bell or panel not found:', {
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
        console.log('Setting up user profile mobile notification bell click handler');
        mobileNotificationBell.addEventListener('click', function() {
            console.log('User profile mobile notification bell clicked');
            mobileNotificationsPanel.classList.toggle('show');
        });
    } else {
        console.log('User profile mobile notification bell or panel not found:', {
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
