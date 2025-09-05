// Patients page functionality
document.addEventListener('DOMContentLoaded', function() {
    console.log('Patients page loaded');
    
    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || currentUser.role !== 'psychologist') {
        window.location.href = 'login.html';
        return;
    }
    
    // Update user info
    const userNameElement = document.getElementById('userName');
    const mobileUserNameElement = document.getElementById('mobileUserName');
    
    if (userNameElement) {
        userNameElement.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    
    if (mobileUserNameElement) {
        mobileUserNameElement.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    
    // Handle logout
    const logoutBtn = document.getElementById('logoutBtn');
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }
    
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }
    
    // Mobile navigation functionality
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu');
    const mobileNavClose = document.querySelector('.mobile-nav-close');
    
    if (mobileNavToggle) {
        mobileNavToggle.addEventListener('click', function() {
            mobileNavOverlay.classList.add('active');
            mobileNavMenu.classList.add('active');
        });
    }
    
    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
        });
    }
    
    if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
        });
    }
    
    // Load notifications
    loadNotifications();
});

// Load notifications
async function loadNotifications() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return;
        
        const response = await fetch(`http://localhost:5000/api/auth/notifications/${currentUser.id}`);
        const notifications = await response.json();
        
        // Update notification badge
        const notificationBadge = document.getElementById('notificationBadge');
        const mobileNotificationBadge = document.getElementById('mobileNotificationBadge');
        
        const unreadCount = notifications.filter(n => !n.isRead).length;
        
        if (notificationBadge) {
            if (unreadCount > 0) {
                notificationBadge.textContent = unreadCount;
                notificationBadge.style.display = 'flex';
            } else {
                notificationBadge.style.display = 'none';
            }
        }
        
        if (mobileNotificationBadge) {
            if (unreadCount > 0) {
                mobileNotificationBadge.textContent = unreadCount;
                mobileNotificationBadge.style.display = 'flex';
            } else {
                mobileNotificationBadge.style.display = 'none';
            }
        }
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
} 