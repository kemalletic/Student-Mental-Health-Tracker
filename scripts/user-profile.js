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
    
    // Load user info for navbar
    loadUserInfo();
    // Notification system is handled by scripts/notifications.js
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
    
    // Initialize student-specific elements
    studentQuickActions = document.getElementById('studentQuickActions');
    
    console.log('DOM elements initialized:', {
        editProfileBtn: !!editProfileBtn,
        saveProfileBtn: !!saveProfileBtn,
        cancelEditBtn: !!cancelEditBtn,
        messageDiv: !!messageDiv,
        studentQuickActions: !!studentQuickActions
    });
    
    // Check if all required elements exist
    const requiredElements = [
        'firstName', 'lastName', 'email', 'institution', 'studentId'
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
        
        // Show/hide Review Assessments button based on user role
        toggleReviewAssessmentsButton();
        
        // Update user role display
        updateUserRoleDisplay();
    } catch (error) {
        console.error('Error parsing user data:', error);
        showMessage('Error loading user data', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    }
}

// Toggle navigation and profile content based on user role
function toggleReviewAssessmentsButton() {
    const studentNav = document.getElementById('studentNav');
    const psychologistNav = document.getElementById('psychologistNav');
    const adminNav = document.getElementById('adminNav');
    const studentMobileNav = document.getElementById('studentMobileNav');
    const psychologistMobileNav = document.getElementById('psychologistMobileNav');
    const adminMobileNav = document.getElementById('adminMobileNav');
    
    if (currentUser && currentUser.role === 'psychologist') {
        // Show psychologist navigation
        if (studentNav) studentNav.style.display = 'none';
        if (psychologistNav) psychologistNav.style.display = 'block';
        if (adminNav) adminNav.style.display = 'none';
        if (studentMobileNav) studentMobileNav.style.display = 'none';
        if (psychologistMobileNav) psychologistMobileNav.style.display = 'block';
        if (adminMobileNav) adminMobileNav.style.display = 'none';
        console.log('Psychologist navigation shown');
        
        // Show psychologist profile content
        showPsychologistProfile();
    } else if (currentUser && currentUser.role === 'admin') {
        // Show admin navigation
        if (studentNav) studentNav.style.display = 'none';
        if (psychologistNav) psychologistNav.style.display = 'none';
        if (adminNav) adminNav.style.display = 'block';
        if (studentMobileNav) studentMobileNav.style.display = 'none';
        if (psychologistMobileNav) psychologistMobileNav.style.display = 'none';
        if (adminMobileNav) adminMobileNav.style.display = 'block';
        console.log('Admin navigation shown - User role:', currentUser.role);
        
        // Show admin profile content
        showAdminProfile();
    } else {
        // Show student navigation
        if (studentNav) studentNav.style.display = 'block';
        if (psychologistNav) psychologistNav.style.display = 'none';
        if (adminNav) adminNav.style.display = 'none';
        if (studentMobileNav) studentMobileNav.style.display = 'block';
        if (psychologistMobileNav) psychologistMobileNav.style.display = 'none';
        if (adminMobileNav) adminMobileNav.style.display = 'none';
        console.log('Student navigation shown');
        
        // Show student profile content
        showStudentProfile();
    }
}

// Update user role display based on actual user role
function updateUserRoleDisplay() {
    const userRoleElement = document.getElementById('userRole');
    if (userRoleElement && currentUser) {
        let roleText = 'Student';
        if (currentUser.role === 'psychologist') {
            roleText = 'Psychologist';
        } else if (currentUser.role === 'admin') {
            roleText = 'Administrator';
        }
        userRoleElement.textContent = roleText;
        console.log('User role display updated to:', roleText);
    }
}

// Show psychologist-specific profile content
function showPsychologistProfile() {
    // Update page title and subtitle
    const profileTitle = document.getElementById('profileTitle');
    const profileSubtitle = document.getElementById('profileSubtitle');
    if (profileTitle) profileTitle.textContent = 'Psychologist Profile';
    if (profileSubtitle) profileSubtitle.textContent = 'Manage your professional information and practice settings';
    
    // Show psychologist quick actions
    const psychologistQuickActions = document.getElementById('psychologistQuickActions');
    const studentQuickActions = document.getElementById('studentQuickActions');
    const adminQuickActions = document.getElementById('adminQuickActions');
    if (psychologistQuickActions) psychologistQuickActions.style.display = 'block';
    if (studentQuickActions) studentQuickActions.style.display = 'none';
    if (adminQuickActions) adminQuickActions.style.display = 'none';
    
    // Show psychologist-specific sections
    const professionalInfoSection = document.getElementById('professionalInfoSection');
    const practicePreferencesSection = document.getElementById('practicePreferencesSection');
    const academicInfoSection = document.getElementById('academicInfoSection');
    const mentalHealthSection = document.getElementById('mentalHealthSection');
    
    if (professionalInfoSection) professionalInfoSection.style.display = 'block';
    if (practicePreferencesSection) practicePreferencesSection.style.display = 'block';
    if (academicInfoSection) academicInfoSection.style.display = 'none';
    if (mentalHealthSection) mentalHealthSection.style.display = 'none';
    
    // Show bell button and profile button above name for psychologist users
    const notificationBell = document.getElementById('notificationBell');
    const mobileNotificationBell = document.getElementById('mobileNotificationBell');
    const profileBtnAbove = document.getElementById('desktopProfileBtn');
    const mobileProfileBtnAbove = document.getElementById('mobileProfileBtn');
    
    if (notificationBell) notificationBell.style.display = 'block';
    if (mobileNotificationBell) mobileNotificationBell.style.display = 'block';
    if (profileBtnAbove) profileBtnAbove.style.display = 'block';
    if (mobileProfileBtnAbove) mobileProfileBtnAbove.style.display = 'block';
    
    console.log('Psychologist profile content shown');
}

// Show student-specific profile content
function showStudentProfile() {
    // Update page title and subtitle
    const profileTitle = document.getElementById('profileTitle');
    const profileSubtitle = document.getElementById('profileSubtitle');
    if (profileTitle) profileTitle.textContent = 'Student Profile';
    if (profileSubtitle) profileSubtitle.textContent = 'Manage your personal information and academic settings';
    
    // Show student quick actions
    const studentQuickActions = document.getElementById('studentQuickActions');
    const psychologistQuickActions = document.getElementById('psychologistQuickActions');
    const adminQuickActions = document.getElementById('adminQuickActions');
    if (studentQuickActions) studentQuickActions.style.display = 'block';
    if (psychologistQuickActions) psychologistQuickActions.style.display = 'none';
    if (adminQuickActions) adminQuickActions.style.display = 'none';
    
    // Show student-specific sections
    const academicInfoSection = document.getElementById('academicInfoSection');
    const mentalHealthSection = document.getElementById('mentalHealthSection');
    const professionalInfoSection = document.getElementById('professionalInfoSection');
    const practicePreferencesSection = document.getElementById('practicePreferencesSection');
    
    if (academicInfoSection) academicInfoSection.style.display = 'block';
    if (mentalHealthSection) mentalHealthSection.style.display = 'block';
    if (professionalInfoSection) professionalInfoSection.style.display = 'none';
    if (practicePreferencesSection) practicePreferencesSection.style.display = 'none';
    
    // Show bell button and profile button above name for student users
    const notificationBell = document.getElementById('notificationBell');
    const mobileNotificationBell = document.getElementById('mobileNotificationBell');
    const profileBtnAbove = document.getElementById('desktopProfileBtn');
    const mobileProfileBtnAbove = document.getElementById('mobileProfileBtn');
    
    if (notificationBell) notificationBell.style.display = 'block';
    if (mobileNotificationBell) mobileNotificationBell.style.display = 'block';
    if (profileBtnAbove) profileBtnAbove.style.display = 'block';
    if (mobileProfileBtnAbove) mobileProfileBtnAbove.style.display = 'block';
    
    console.log('Student profile content shown');
}

// Show admin-specific profile content
function showAdminProfile() {
    // Update page title and subtitle
    const profileTitle = document.getElementById('profileTitle');
    const profileSubtitle = document.getElementById('profileSubtitle');
    if (profileTitle) profileTitle.textContent = 'Admin Profile';
    if (profileSubtitle) profileSubtitle.textContent = 'Manage your administrative account and system settings';
    
    // Show admin quick actions
    const studentQuickActions = document.getElementById('studentQuickActions');
    const psychologistQuickActions = document.getElementById('psychologistQuickActions');
    const adminQuickActions = document.getElementById('adminQuickActions');
    if (studentQuickActions) studentQuickActions.style.display = 'none';
    if (psychologistQuickActions) psychologistQuickActions.style.display = 'none';
    if (adminQuickActions) adminQuickActions.style.display = 'block';
    
    // Hide all role-specific sections for admin (admin doesn't need academic or professional info)
    const academicInfoSection = document.getElementById('academicInfoSection');
    const mentalHealthSection = document.getElementById('mentalHealthSection');
    const professionalInfoSection = document.getElementById('professionalInfoSection');
    const practicePreferencesSection = document.getElementById('practicePreferencesSection');
    
    if (academicInfoSection) academicInfoSection.style.display = 'none';
    if (mentalHealthSection) mentalHealthSection.style.display = 'none';
    if (professionalInfoSection) professionalInfoSection.style.display = 'none';
    if (practicePreferencesSection) practicePreferencesSection.style.display = 'none';
    
    // Hide bell button but show profile button for admin users
    const notificationBell = document.getElementById('notificationBell');
    const mobileNotificationBell = document.getElementById('mobileNotificationBell');
    const profileBtnAbove = document.getElementById('desktopProfileBtn');
    const mobileProfileBtnAbove = document.getElementById('mobileProfileBtn');
    
    console.log('Admin profile - Hiding notification elements, showing profile button:', {
        notificationBell: !!notificationBell,
        mobileNotificationBell: !!mobileNotificationBell,
        profileBtnAbove: !!profileBtnAbove,
        mobileProfileBtnAbove: !!mobileProfileBtnAbove
    });
    
    if (notificationBell) notificationBell.style.display = 'none';
    if (mobileNotificationBell) mobileNotificationBell.style.display = 'none';
    if (profileBtnAbove) profileBtnAbove.style.display = 'block';
    if (mobileProfileBtnAbove) mobileProfileBtnAbove.style.display = 'block';
    
    console.log('Admin profile content shown');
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
            console.log('Attempting to fetch profile from backend...');
            console.log('API URL:', `${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`);
            console.log('Auth token present:', !!localStorage.getItem('authToken'));
            
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                }
            });
            
            console.log('Backend response status:', response.status);
            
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
                const errorText = await response.text();
                console.error('Backend error response:', errorText);
                throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
            }
        } catch (backendError) {
            console.error('Backend error details:', backendError);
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
    document.getElementById('institution').value = profileData.institution || '';
    
    // Academic Information (Student Only)
    document.getElementById('studentId').value = profileData.studentId || '';
    
    // Professional Information (Psychologist Only)
    document.getElementById('license').value = profileData.license || '';
    document.getElementById('specialization').value = profileData.specialization || '';
    document.getElementById('experience').value = profileData.experience || '';
    
    // Update verification status
    const verificationStatus = document.getElementById('verificationStatus');
    if (verificationStatus) {
        if (profileData.isVerified) {
            verificationStatus.textContent = 'Verified';
            verificationStatus.className = 'status-badge verified';
        } else {
            verificationStatus.textContent = 'Not Verified';
            verificationStatus.className = 'status-badge not-verified';
        }
    }
    
    
    // Update stats
    updateProfileStats(profileData);
    
    // Show/hide role-specific sections
    console.log('About to show sections for role:', profileData.role);
    showRoleSpecificSections(profileData.role);
    
    // Set form fields to read-only initially
    setFormReadOnly(true);
}


// Update profile statistics
function updateProfileStats(profileData) {
    // Profile stats will be updated when psychologist is assigned
    // Currently no stats to display
}

// Show/hide role-specific sections based on user role
function showRoleSpecificSections(userRole) {
    console.log('Showing sections for role:', userRole);
    
    // Get section elements
    const studentQuickActions = document.getElementById('studentQuickActions');
    const psychologistQuickActions = document.getElementById('psychologistQuickActions');
    const adminQuickActions = document.getElementById('adminQuickActions');
    
    if (userRole === 'student') {
        // Show student-specific sections
        if (studentQuickActions) {
            studentQuickActions.style.display = 'block';
            console.log('Student quick actions shown');
        }
        if (psychologistQuickActions) {
            psychologistQuickActions.style.display = 'none';
            console.log('Psychologist quick actions hidden');
        }
        if (adminQuickActions) {
            adminQuickActions.style.display = 'none';
            console.log('Admin quick actions hidden');
        }
    } else if (userRole === 'psychologist') {
        // Show psychologist-specific sections
        if (studentQuickActions) {
            studentQuickActions.style.display = 'none';
            console.log('Student quick actions hidden');
        }
        if (psychologistQuickActions) {
            psychologistQuickActions.style.display = 'block';
            console.log('Psychologist quick actions shown');
        }
        if (adminQuickActions) {
            adminQuickActions.style.display = 'none';
            console.log('Admin quick actions hidden');
        }
    } else if (userRole === 'admin') {
        // Show admin-specific sections
        if (studentQuickActions) {
            studentQuickActions.style.display = 'none';
            console.log('Student quick actions hidden');
        }
        if (psychologistQuickActions) {
            psychologistQuickActions.style.display = 'none';
            console.log('Psychologist quick actions hidden');
        }
        if (adminQuickActions) {
            adminQuickActions.style.display = 'block';
            console.log('Admin quick actions shown');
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
            console.log('Attempting to save profile to backend...');
            console.log('API URL:', `${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`);
            console.log('Profile data to save:', profileData);
            console.log('Auth token present:', !!localStorage.getItem('authToken'));
            
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(profileData)
            });
            
            console.log('Backend save response status:', response.status);
            
            if (response.ok) {
                const updatedProfile = await response.json();
                console.log('Profile updated successfully in backend:', updatedProfile);
                
                // Update local storage
                localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
                
                // Update current user data
                currentUser.firstName = updatedProfile.firstName;
                currentUser.lastName = updatedProfile.lastName;
                currentUser.email = updatedProfile.email;
                currentUser.institution = updatedProfile.institution;
                currentUser.studentId = updatedProfile.studentId;
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                
                // Update original data
                originalProfileData = { ...updatedProfile };
                
                // Exit edit mode
                isEditMode = false;
                setFormReadOnly(true);
                
                showMessage('Profile saved to database successfully!', 'success');
                
                // Update stats
                updateProfileStats(updatedProfile);
                
                return;
            } else {
                const errorText = await response.text();
                console.error('Backend save error response:', errorText);
                console.error('Backend response error:', {
                    status: response.status,
                    statusText: response.statusText,
                    errorText: errorText
                });
                throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
            }
        } catch (backendError) {
            console.error('Backend save failed, falling back to localStorage:', backendError);
            console.error('Error details:', {
                message: backendError.message,
                profileData: profileData,
                userId: currentUser.id,
                apiUrl: `${API_CONFIG.BASE_URL}/api/auth/profile/${currentUser.id}`
            });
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
        
        showMessage('Profile saved locally (database unavailable - changes will not persist across devices)', 'warning');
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
        institution: document.getElementById('institution').value.trim(),
        studentId: document.getElementById('studentId').value.trim(),
        license: document.getElementById('license').value.trim(),
        specialization: document.getElementById('specialization').value.trim(),
        experience: parseInt(document.getElementById('experience').value) || 0,
        role: currentUser.role,
        updatedAt: new Date().toISOString()
    };
    
    
    return formData;
}


// Navigate to appropriate dashboard
function goToDashboard() {
    if (currentUser && currentUser.role === 'psychologist') {
        window.location.href = 'psychologist-dashboard.html';
    } else if (currentUser && currentUser.role === 'admin') {
        window.location.href = 'admin-dashboard.html';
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

// Notification functions are handled by scripts/notifications.js
