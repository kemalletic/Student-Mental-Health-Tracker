// DOM Elements
const moodChart = document.querySelector('.mood-chart');
const actionButtons = document.querySelectorAll('.action-btn');
const navLinks = document.querySelectorAll('.nav-links a');
const pages = document.querySelectorAll('.page');
const userName = document.getElementById('userName');
const welcomeName = document.getElementById('welcomeName');
const logoutBtn = document.getElementById('logoutBtn');

// Sample mood data for the chart
const moodData = [
    { day: 'Mon', mood: 4 },
    { day: 'Tue', mood: 3 },
    { day: 'Wed', mood: 5 },
    { day: 'Thu', mood: 4 },
    { day: 'Fri', mood: 2 },
    { day: 'Sat', mood: 3 },
    { day: 'Sun', mood: 4 }
];

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Set user information
    const fullName = currentUser.firstName && currentUser.lastName ? 
        `${currentUser.firstName} ${currentUser.lastName}` : 'User';
    if (userName) userName.textContent = fullName;
    if (welcomeName) welcomeName.textContent = fullName;

    // Show role-specific dashboard
    showRoleSpecificDashboard(currentUser.role);

    // Initialize components
    initializeMoodChart();
    setupEventListeners();
    loadUserData(currentUser);
});

// Show role-specific dashboard
function showRoleSpecificDashboard(role) {
    // Hide all dashboards
    document.querySelectorAll('[data-role]').forEach(dashboard => {
        dashboard.classList.remove('active');
    });

    // Show the appropriate dashboard
    const roleDashboard = document.querySelector(`[data-role="${role}"]`);
    if (roleDashboard) {
        roleDashboard.classList.add('active');
    }

    // Update navigation based on role
    updateNavigationForRole(role);
}

// Update navigation based on role
function updateNavigationForRole(role) {
    const navLinks = document.querySelectorAll('.nav-links a');
    
    // Hide all links first
    navLinks.forEach(link => {
        link.style.display = 'none';
    });

    // Show role-specific links
    switch(role) {
        case 'student':
            document.querySelector('[data-page="dashboard"]').style.display = 'block';

            document.querySelector('[data-page="resources"]').style.display = 'block';
            document.querySelector('[data-page="profile"]').style.display = 'block';
            break;
        case 'psychologist':
            document.querySelector('[data-page="dashboard"]').style.display = 'block';
            document.querySelector('[data-page="patients"]').style.display = 'block';
            document.querySelector('[data-page="appointments"]').style.display = 'block';
            document.querySelector('[data-page="reports"]').style.display = 'block';
            document.querySelector('[data-page="profile"]').style.display = 'block';
            break;
        case 'admin':
            document.querySelector('[data-page="dashboard"]').style.display = 'block';
            document.querySelector('[data-page="users"]').style.display = 'block';
            document.querySelector('[data-page="reports"]').style.display = 'block';
            document.querySelector('[data-page="settings"]').style.display = 'block';
            document.querySelector('[data-page="profile"]').style.display = 'block';
            break;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Navigation links
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = link.getAttribute('data-page');
            showPage(pageId);
            
            // Update active state
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // Action buttons
    actionButtons.forEach(button => {
        button.addEventListener('click', handleActionButtonClick);
    });

    // Logout button
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

// Show specific page
function showPage(pageId) {
    pages.forEach(page => {
        if (page.id === pageId) {
            page.classList.add('active');
        } else {
            page.classList.remove('active');
        }
    });
}

// Handle action button clicks
function handleActionButtonClick(event) {
    const button = event.currentTarget;
    const action = button.getAttribute('data-action');
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    switch(currentUser.role) {
        case 'student':
            handleStudentActions(action);
            break;
        case 'psychologist':
            handlePsychologistActions(action);
            break;
        case 'admin':
            handleAdminActions(action);
            break;
    }
}

// Handle student-specific actions
function handleStudentActions(action) {
    switch(action) {

        case 'view-progress':
            openProgressModal();
            break;
        case 'schedule-session':
            openSchedulingModal();
            break;
        case 'view-resources':
            showPage('resources');
            break;
    }
}

// Handle psychologist-specific actions
function handlePsychologistActions(action) {
    switch(action) {
        case 'add-patient':
            openNewPatientModal();
            break;
        case 'view-appointments':
            openAppointmentsModal();
            break;

        case 'start-session':
            startSession();
            break;
    }
}

// Handle admin-specific actions
function handleAdminActions(action) {
    switch(action) {
        case 'manage-users':
            openUserManagement();
            break;
        case 'view-reports':
            openReports();
            break;
        case 'system-settings':
            openSystemSettings();
            break;
    }
}

// Load user-specific data
function loadUserData(user) {
    // Load user's mood history
    loadMoodHistory(user.id);
    
    // Load user's appointments
    loadAppointments(user.id);
    

}

// Load mood history
function loadMoodHistory(userId) {
    const moodHistory = JSON.parse(localStorage.getItem(`moodHistory_${userId}`)) || [];
    updateMoodChart(moodHistory);
}

// Load appointments
function loadAppointments(userId) {
    const appointments = JSON.parse(localStorage.getItem(`appointments_${userId}`)) || [];
    updateAppointmentsList(appointments);
}



// Update mood chart
function updateMoodChart(moodHistory) {
    if (!moodChart) return;
    
    const chartContainer = document.createElement('div');
    chartContainer.className = 'mood-chart-container';
    
    moodHistory.forEach(data => {
        const barContainer = document.createElement('div');
        barContainer.className = 'mood-bar-container';
        
        const bar = document.createElement('div');
        bar.className = 'mood-bar';
        bar.style.height = `${data.mood * 20}px`;
        bar.style.backgroundColor = getMoodColor(data.mood);
        
        const label = document.createElement('div');
        label.className = 'mood-label';
        label.textContent = new Date(data.date).toLocaleDateString('en-US', { weekday: 'short' });
        
        barContainer.appendChild(bar);
        barContainer.appendChild(label);
        chartContainer.appendChild(barContainer);
    });
    
    moodChart.innerHTML = '';
    moodChart.appendChild(chartContainer);
}

// Get color based on mood level
function getMoodColor(mood) {
    const colors = [
        '#FF6B6B', // Very Bad
        '#FFA07A', // Bad
        '#FFD700', // Neutral
        '#98FB98', // Good
        '#32CD32'  // Very Good
    ];
    return colors[mood - 1];
}

// Handle logout
function handleLogout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}



function openProgressModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close">&times;</span>
            <h2>Progress Report</h2>
            <div class="progress-content">
                <!-- Progress content -->
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    setupModal(modal);
}

function setupModal(modal) {
    const closeBtn = modal.querySelector('.close');
    closeBtn.addEventListener('click', () => {
        modal.remove();
    });

    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.remove();
        }
    });
} 