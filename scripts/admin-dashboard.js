document.addEventListener('DOMContentLoaded', function() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Update user information
    const userNameElement = document.getElementById('userName');
    const welcomeNameElement = document.getElementById('welcomeName');
    
    // Use firstName and lastName to construct full name
    const fullName = currentUser.firstName && currentUser.lastName ? 
        `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator';
    
    if (userNameElement) userNameElement.textContent = fullName;
    if (welcomeNameElement) welcomeNameElement.textContent = fullName;

    // Mobile navigation elements
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu');
    const mobileNavClose = document.querySelector('.mobile-nav-close');

    // Update mobile navigation user info
    const mobileUserName = document.getElementById('mobileUserName');
    if (mobileUserName) {
        mobileUserName.textContent = fullName;
    }

    // Handle logout
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    });

    // Mobile navigation functionality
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

    // Handle mobile logout
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }

    // Initialize system stats
    initializeSystemStats();
    // Initialize system activities
    initializeSystemActivities();
    // Initialize system health
    initializeSystemHealth();
});

function initializeSystemStats() {
    const statsGrid = document.querySelector('.stats-grid');
    if (!statsGrid) return;

    // Fetch real system stats from backend
    fetch('http://localhost:5000/api/auth/admin-stats')
        .then(response => response.json())
        .then(data => {
            const stats = [
                { value: data.totalStudents, label: 'Total Students' },
                { value: data.totalPsychologists, label: 'Psychologists' },
                { value: data.activeUsersPercent + '%', label: 'Active Users' }
            ];
            statsGrid.innerHTML = '';
            stats.forEach(stat => {
                const statItem = document.createElement('div');
                statItem.className = 'stat-item';
                statItem.innerHTML = `
                    <div class="stat-value">${stat.value}</div>
                    <div class="stat-label">${stat.label}</div>
                `;
                statsGrid.appendChild(statItem);
            });
        })
        .catch(error => {
            statsGrid.innerHTML = '<div class="stat-error">Failed to load statistics</div>';
            console.error('Error fetching system stats:', error);
        });
}

function initializeSystemActivities() {
    const activityList = document.querySelector('.activity-list');
    if (!activityList) return;

    fetch('http://localhost:5000/api/auth/admin/activities')
        .then(response => response.json())
        .then(activities => {
            activityList.innerHTML = '';
            if (activities.length === 0) {
                activityList.innerHTML = '<li>No recent activities.</li>';
                return;
            }
            activities.forEach(activity => {
                let icon = '<i class="fas fa-info-circle"></i>';
                if (activity.type === 'user') icon = '<i class="fas fa-user-plus"></i>';
                if (activity.type === 'system') icon = '<i class="fas fa-file-alt"></i>';
                if (activity.type === 'security') icon = '<i class="fas fa-shield-alt"></i>';
                const date = new Date(activity.createdAt);
                const formattedDate = date.toLocaleString();
                activityList.innerHTML += `
                    <li>
                        ${icon}
                        <span>${activity.message}</span>
                        <span class="activity-date" style="float:right;color:#888;font-size:0.9em;">${formattedDate}</span>
                    </li>
                `;
            });
        })
        .catch(error => {
            activityList.innerHTML = '<li>Failed to load activities.</li>';
            console.error('Error fetching activities:', error);
        });
}

function initializeSystemHealth() {
    const healthMetrics = document.querySelector('.health-metrics');
    if (!healthMetrics) return;

    fetch('http://localhost:5000/api/auth/health')
        .then(response => response.json())
        .then(data => {
            healthMetrics.innerHTML = '';
            // Server Status
            healthMetrics.innerHTML += `
                <div class="metric">
                    <span class="metric-label">Server Status</span>
                    <span class="metric-value ${data.server === 'online' ? 'success' : 'error'}">${data.server.charAt(0).toUpperCase() + data.server.slice(1)}</span>
                </div>
            `;
            // Database Status
            healthMetrics.innerHTML += `
                <div class="metric">
                    <span class="metric-label">Database</span>
                    <span class="metric-value ${data.database === 'connected' ? 'success' : 'error'}">${data.database.charAt(0).toUpperCase() + data.database.slice(1)}</span>
                </div>
            `;
        })
        .catch(error => {
            healthMetrics.innerHTML = '<div class="metric"><span class="metric-label">System Health</span><span class="metric-value error">Failed to load</span></div>';
            console.error('Error fetching system health:', error);
        });
} 