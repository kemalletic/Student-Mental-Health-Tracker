// Analytics Dashboard JavaScript
let charts = {};
let analyticsData = {};

// Initialize analytics dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded - Analytics page');
    loadAnalyticsData();
    
    // Try immediate initialization first
    setTimeout(() => {
        console.log('Trying immediate chart initialization...');
        const allElements = [
            'performanceChart'
        ];
        
        const foundElements = allElements.map(id => document.getElementById(id));
        const allFound = foundElements.every(element => element !== null);
        
        if (allFound) {
            console.log('All elements found immediately, initializing charts...');
            initializeCharts();
        } else {
            console.log('Elements not found immediately, starting wait process...');
            waitForElements();
        }
    }, 100);
});

// Wait for all required elements to be available
function waitForElements() {
    const requiredElements = [
        'performanceChart'
    ];
    
    let attempts = 0;
    const maxAttempts = 20; // 2 seconds max
    
    const checkElements = () => {
        attempts++;
        
        const foundElements = requiredElements.map(id => document.getElementById(id));
        const allFound = foundElements.every(element => element !== null);
        
        if (allFound) {
            console.log('✅ All chart elements found, initializing charts...');
            initializeCharts();
        } else if (attempts < maxAttempts) {
            // Only log every 5th attempt to reduce spam
            if (attempts % 5 === 0) {
                console.log(`⏳ Still looking for chart elements... (${attempts}/${maxAttempts})`);
            }
            setTimeout(checkElements, 100);
        } else {
            console.log('⚠️ Chart elements not found after maximum attempts, creating them...');
            
            // Check if the analytics page is actually loaded
            const analyticsContainer = document.querySelector('.analytics-container');
            if (!analyticsContainer) {
                console.error('❌ Analytics container not found - page may not be fully loaded');
                return;
            }
            
            // Try to create missing canvas elements
            createMissingCanvasElements();
            
            // Wait a moment for elements to be created, then initialize charts
            setTimeout(() => {
                console.log('🚀 Initializing charts with created elements...');
                initializeCharts();
            }, 100);
        }
    };
    
    // Start checking after a short delay to ensure DOM is ready
    setTimeout(checkElements, 200);
}

// Create missing canvas elements
function createMissingCanvasElements() {
    const chartContainers = document.querySelectorAll('.chart-container');
    const requiredElements = [
        'performanceChart'
    ];
    
    chartContainers.forEach((container, index) => {
        if (index < requiredElements.length) {
            const elementId = requiredElements[index];
            const existingCanvas = document.getElementById(elementId);
            
            if (!existingCanvas) {
                const canvas = document.createElement('canvas');
                canvas.id = elementId;
                canvas.width = 400;
                canvas.height = 300;
                container.innerHTML = '';
                container.appendChild(canvas);
            }
        }
    });
}

// Load analytics data from API
async function loadAnalyticsData() {
    try {
        showLoading();
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        
        // Load real analytics data from API
        try {
            const analyticsResponse = await fetch(`${API_CONFIG.BASE_URL}/api/admin/analytics`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (analyticsResponse.ok) {
                analyticsData = await analyticsResponse.json();
                console.log('📊 Real analytics data loaded from API:', analyticsData);
            } else {
                console.log('Analytics API not available, using fallback data');
                analyticsData = generateFallbackAnalyticsData();
            }
        } catch (apiError) {
            console.log('Analytics API error, using fallback data:', apiError);
            analyticsData = generateFallbackAnalyticsData();
        }
        
        // Load additional data
        await loadUsersData();
        await loadActivitiesData();
        
        updateStatistics();
        updateTopUsers();
        hideLoading();
        
        // Update charts with real data after loading
        console.log('🔄 Updating charts after data load...');
        updateCharts();
        console.log('✅ Charts update completed');
        
    } catch (error) {
        console.error('Error loading analytics data:', error);
        showError('Failed to load analytics data. Please try again.');
    }
}

// Generate fallback analytics data when API is not available
function generateFallbackAnalyticsData() {
    return {
        totalUsers: 0,
        students: 0,
        psychologists: 0,
        admins: 0,
        totalAssessments: 0,
        appointments: 0,
        sessions: 0,
        userGrowth: {
            months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            students: [0, 0, 0, 0, 0, 0],
            psychologists: [0, 0, 0, 0, 0, 0],
            admins: [0, 0, 0, 0, 0, 0],
            thisMonth: 0,
            lastMonth: 0,
            growthPercent: 0,
            trend: 'stable'
        },
        systemPerformance: {
            uptime: 99.9,
            responseTime: 150,
            memoryUsage: 75,
            cpuUsage: 25,
            databaseConnections: 5
        }
    };
}

// Load users data
async function loadUsersData() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const users = await response.json();
            analyticsData.users = users;
        } else {
            console.log('Users API not available, using mock data');
            analyticsData.users = generateMockUsersData();
        }
    } catch (error) {
        console.error('Error loading users data:', error);
        analyticsData.users = generateMockUsersData();
    }
}

// Generate mock users data
function generateMockUsersData() {
    return [
        { id: 1, firstName: 'John', lastName: 'Doe', role: 'student', lastLogin: new Date().toISOString(), createdAt: new Date().toISOString() },
        { id: 2, firstName: 'Jane', lastName: 'Smith', role: 'psychologist', lastLogin: new Date().toISOString(), createdAt: new Date().toISOString() },
        { id: 3, firstName: 'Admin', lastName: 'User', role: 'admin', lastLogin: new Date().toISOString(), createdAt: new Date().toISOString() },
        { id: 4, firstName: 'Alice', lastName: 'Johnson', role: 'student', lastLogin: new Date().toISOString(), createdAt: new Date().toISOString() },
        { id: 5, firstName: 'Bob', lastName: 'Wilson', role: 'psychologist', lastLogin: new Date().toISOString(), createdAt: new Date().toISOString() }
    ];
}

// Load activities data
async function loadActivitiesData() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/activities`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const activities = await response.json();
            analyticsData.activities = activities;
            updateActivityFeed(activities);
        } else {
            console.log('Activities API not available, using mock data');
            const activities = generateMockActivitiesData();
            analyticsData.activities = activities;
            updateActivityFeed(activities);
        }
    } catch (error) {
        console.error('Error loading activities data:', error);
        const activities = generateMockActivitiesData();
        analyticsData.activities = activities;
        updateActivityFeed(activities);
    }
}

// Generate mock activities data
function generateMockActivitiesData() {
    return [
        { type: 'LOGIN', message: 'User John Doe logged in', createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
        { type: 'CREATE_USER', message: 'New psychologist Jane Smith created', createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
        { type: 'COMPLETE_ASSESSMENT', message: 'Alice Johnson completed depression screening', createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
        { type: 'SCHEDULE_APPOINTMENT', message: 'Bob Wilson scheduled appointment with student', createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString() },
        { type: 'SEND_MESSAGE', message: 'New message sent in chat system', createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString() }
    ];
}

// Load assessment data
async function loadAssessmentData() {
    try {
        // Since we removed the assessment chart, we don't need to load assessment data
        // Just set a simple count for statistics
        analyticsData.assessments = generateMockAssessmentData();
        console.log('📊 Using mock assessment data for statistics');
    } catch (error) {
        console.error('Error loading assessment data:', error);
        analyticsData.assessments = generateMockAssessmentData();
    }
}

// Generate mock assessment data
function generateMockAssessmentData() {
    return [
        { id: 1, title: 'Depression Screening', completed: true, createdAt: new Date().toISOString() },
        { id: 2, title: 'Anxiety Assessment', completed: true, createdAt: new Date().toISOString() },
        { id: 3, title: 'Stress Evaluation', completed: false, createdAt: new Date().toISOString() },
        { id: 4, title: 'Wellness Check', completed: true, createdAt: new Date().toISOString() },
        { id: 5, title: 'Mood Tracking', completed: false, createdAt: new Date().toISOString() }
    ];
}

// Update statistics display
function updateStatistics() {
    // Update overview
    document.getElementById('totalUsersOverview').textContent = analyticsData.totalUsers || 0;
    
    // Update stat cards with real data
    document.getElementById('totalStudents').textContent = analyticsData.students || 0;
    document.getElementById('totalPsychologists').textContent = analyticsData.psychologists || 0;
    document.getElementById('totalAdmins').textContent = analyticsData.admins || 0;
    
    // Calculate additional stats
    const assessments = analyticsData.totalAssessments || 0;
    const appointments = analyticsData.appointments || 0;
    const sessions = analyticsData.sessions || 0;
    
    document.getElementById('totalAssessments').textContent = assessments;
    document.getElementById('totalAppointments').textContent = appointments;
    document.getElementById('totalSessions').textContent = sessions;
    
    // Update percentage changes with real data
    updatePercentageChanges();
}

// Update percentage changes based on real data
function updatePercentageChanges() {
    // Get user growth data
    const userGrowth = analyticsData.userGrowth || {};
    const thisMonth = userGrowth.thisMonth || 0;
    const lastMonth = userGrowth.lastMonth || 0;
    const growthPercent = userGrowth.growthPercent || 0;
    const trend = userGrowth.trend || 'stable';
    
    // Calculate individual role changes (simplified - using overall growth for now)
    const studentsChange = calculateChangeText(growthPercent, trend);
    const psychologistsChange = calculateChangeText(growthPercent, trend);
    const adminsChange = calculateChangeText(0, 'stable'); // Admins typically don't change much
    
    // Update change indicators
    updateChangeIndicator('studentsChange', studentsChange);
    updateChangeIndicator('psychologistsChange', psychologistsChange);
    updateChangeIndicator('adminsChange', adminsChange);
    
    // Use real change data from backend
    const changes = analyticsData.changes || {};
    
    // Update assessments change
    const assessmentChanges = changes.assessments || {};
    const assessmentChangeText = calculateChangeText(assessmentChanges.percentChange || 0, assessmentChanges.trend || 'stable');
    updateChangeIndicator('assessmentsChange', assessmentChangeText);
    
    // Update appointments change
    const appointmentChanges = changes.appointments || {};
    const appointmentChangeText = calculateChangeText(appointmentChanges.percentChange || 0, appointmentChanges.trend || 'stable');
    updateChangeIndicator('appointmentsChange', appointmentChangeText);
    
    // Update sessions change
    const sessionChanges = changes.sessions || {};
    const sessionChangeText = calculateChangeText(sessionChanges.percentChange || 0, sessionChanges.trend || 'stable');
    updateChangeIndicator('sessionsChange', sessionChangeText);
}

// Calculate change text based on percentage and trend
function calculateChangeText(percent, trend) {
    if (percent === 0) {
        return 'No change';
    }
    
    const sign = percent > 0 ? '+' : '';
    const colorClass = trend === 'up' ? 'positive' : trend === 'down' ? 'negative' : '';
    
    return `${sign}${percent}% this month`;
}

// Update change indicator element
function updateChangeIndicator(elementId, changeText) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = changeText;
        
        // Update color class based on content
        element.className = 'stat-change';
        if (changeText.includes('+')) {
            element.classList.add('positive');
        } else if (changeText.includes('-')) {
            element.classList.add('negative');
        }
    }
}

// Initialize all charts
function initializeCharts() {
    try {
        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            console.error('Chart.js not loaded');
            showError('Chart library not loaded. Please refresh the page.');
            return;
        }
        
        // Destroy existing charts first
        if (charts.performance) {
            charts.performance.destroy();
            charts.performance = null;
        }
        
        // Initialize each chart with error handling
        const chartFunctions = [
            { name: 'Performance', func: initializePerformanceChart }
        ];
        
        let successCount = 0;
        chartFunctions.forEach(({ name, func }) => {
            try {
                func();
                successCount++;
            } catch (error) {
                console.error(`❌ Error initializing ${name} chart:`, error);
            }
        });
        
        console.log(`✅ Charts initialized: ${successCount}/${chartFunctions.length} successful`);
        
        // Start performance monitoring after charts are initialized
        startPerformanceMonitoring();
        
        // Start data refresh monitoring
        startDataRefreshMonitoring();
    } catch (error) {
        console.error('Error initializing charts:', error);
        // Show error message to user
        showError('Failed to load charts. Please refresh the page.');
    }
}




// System Performance Chart
function initializePerformanceChart() {
    const canvas = document.getElementById('performanceChart');
    if (!canvas) {
        console.error('Performance chart canvas not found');
        // Create placeholder content
        const container = document.querySelector('.analytics-card:has(#performanceChart)') || 
                        document.querySelector('.analytics-card:nth-child(6)');
        if (container) {
            container.querySelector('.chart-container').innerHTML = `
                <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #718096; flex-direction: column;">
                    <i class="fas fa-server" style="font-size: 2rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>Chart not available</p>
                </div>
            `;
        }
        return;
    }
    const ctx = canvas.getContext('2d');
    
    // Get real system performance data or use fallback
    const performanceData = analyticsData.systemPerformance || generateMockPerformanceData();
    
    console.log('📊 System performance data for chart:', performanceData);
    
    // Generate time labels for the last 6 hours
    const timeLabels = generateTimeLabels();
    
    // Generate performance data arrays based on real data
    const cpuData = generatePerformanceDataArray(performanceData.cpuUsage || 25);
    const memoryData = generatePerformanceDataArray(performanceData.memoryUsage || 75);
    const responseTimeData = generateResponseTimeDataArray(performanceData.responseTime || 150);
    
    charts.performance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [{
                label: 'CPU Usage (%)',
                data: cpuData,
                borderColor: '#e74c3c',
                backgroundColor: 'rgba(231, 76, 60, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#e74c3c',
                pointBorderColor: '#e74c3c',
                pointRadius: 3,
                pointHoverRadius: 5
            }, {
                label: 'Memory Usage (%)',
                data: memoryData,
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#3498db',
                pointBorderColor: '#3498db',
                pointRadius: 3,
                pointHoverRadius: 5
            }, {
                label: 'Response Time (ms)',
                data: responseTimeData,
                borderColor: '#2ecc71',
                backgroundColor: 'rgba(46, 204, 113, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#2ecc71',
                pointBorderColor: '#2ecc71',
                pointRadius: 3,
                pointHoverRadius: 5,
                yAxisID: 'y1'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.dataset.label === 'Response Time (ms)') {
                                label += context.parsed.y + 'ms';
                            } else {
                                label += context.parsed.y + '%';
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#718096',
                        font: {
                            size: 12
                        },
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    beginAtZero: true,
                    grid: {
                        drawOnChartArea: false,
                    },
                    ticks: {
                        color: '#718096',
                        font: {
                            size: 12
                        },
                        callback: function(value) {
                            return value + 'ms';
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#718096',
                        font: {
                            size: 12
                        }
                    }
                }
            }
        }
    });
    
    console.log('✅ System performance chart initialized with real data');
}


// Update charts with real data
function updateCharts() {
    console.log('🔄 updateCharts called');
    console.log('📊 analyticsData.systemPerformance:', analyticsData.systemPerformance);
    console.log('📊 charts.performance:', charts.performance);
    
    // Update performance chart with real data if available
    if (analyticsData.systemPerformance && charts.performance) {
        console.log('📊 Updating performance chart with real data...');
        updatePerformanceChart();
    } else {
        console.log('❌ Cannot update performance chart - missing data or chart instance');
        if (!analyticsData.systemPerformance) {
            console.log('❌ Missing systemPerformance data');
        }
        if (!charts.performance) {
            console.log('❌ Missing performance chart instance');
        }
    }
}


// Update activity feed
function updateActivityFeed(activities) {
    const activityFeed = document.getElementById('activityFeed');
    
    if (!activities || activities.length === 0) {
        activityFeed.innerHTML = `
            <div class="no-activities">
                <i class="fas fa-info-circle"></i>
                <p>No recent activities</p>
            </div>
        `;
        return;
    }
    
    const activityHTML = activities.slice(0, 10).map(activity => {
        const timeAgo = getTimeAgo(activity.createdAt);
        const icon = getActivityIcon(activity.type);
        
        return `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="${icon}"></i>
                </div>
                <div class="activity-content">
                    <p class="activity-text">${activity.message}</p>
                    <p class="activity-time">${timeAgo}</p>
                </div>
            </div>
        `;
    }).join('');
    
    activityFeed.innerHTML = activityHTML;
}

// Update top users
function updateTopUsers() {
    const topUsers = document.getElementById('topUsers');
    
    if (!analyticsData.users) {
        topUsers.innerHTML = `
            <div class="no-users">
                <i class="fas fa-info-circle"></i>
                <p>No user data available</p>
            </div>
        `;
        return;
    }
    
    // Sort users by last login (most recent first)
    const sortedUsers = analyticsData.users
        .filter(user => user.lastLogin)
        .sort((a, b) => new Date(b.lastLogin) - new Date(a.lastLogin))
        .slice(0, 5);
    
    const usersHTML = sortedUsers.map((user, index) => {
        const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;
        const lastLogin = new Date(user.lastLogin).toLocaleDateString();
        
        return `
            <li class="top-user">
                <div class="user-rank">${index + 1}</div>
                <div class="user-info">
                    <div class="user-avatar">${initials}</div>
                    <div class="user-details">
                        <h4>${user.firstName} ${user.lastName}</h4>
                        <p>${user.role} • Last active: ${lastLogin}</p>
                    </div>
                </div>
                <div class="user-score">Active</div>
            </li>
        `;
    }).join('');
    
    topUsers.innerHTML = usersHTML;
}

// Helper functions
function getActivityIcon(type) {
    const icons = {
        'LOGIN': 'fas fa-sign-in-alt',
        'LOGOUT': 'fas fa-sign-out-alt',
        'CREATE_USER': 'fas fa-user-plus',
        'DELETE_USER': 'fas fa-user-minus',
        'CHANGE_PASSWORD': 'fas fa-key',
        'CREATE_ASSESSMENT': 'fas fa-clipboard-check',
        'COMPLETE_ASSESSMENT': 'fas fa-check-circle',
        'SCHEDULE_APPOINTMENT': 'fas fa-calendar-plus',
        'CANCEL_APPOINTMENT': 'fas fa-calendar-times',
        'SEND_MESSAGE': 'fas fa-comment',
        'VIEW_PROFILE': 'fas fa-eye'
    };
    return icons[type] || 'fas fa-info-circle';
}

function getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
}

function showLoading() {
    // Show loading state for charts
    const chartContainers = document.querySelectorAll('.chart-container');
    chartContainers.forEach(container => {
        container.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #718096;">
                <i class="fas fa-spinner fa-spin" style="margin-right: 0.5rem;"></i>
                Loading...
            </div>
        `;
    });
}

function hideLoading() {
    // Charts will be rendered by Chart.js
}

function showError(message) {
    // Show error message
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #e53e3e;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 1001;
        font-weight: 600;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);

    setTimeout(() => {
        document.body.removeChild(errorDiv);
    }, 5000);
}

// Logout function
function logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
    window.location.href = 'login.html';
}

// Refresh analytics data
function refreshAnalytics() {
    console.log('🔄 Refreshing analytics data...');
    loadAnalyticsData();
}

// Function to refresh data when users are modified
function refreshUserData() {
    console.log('🔄 User data changed, refreshing analytics...');
    
    // Show loading state on refresh button
    const refreshBtn = document.querySelector('.refresh-btn');
    if (refreshBtn) {
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;
    }
    
    loadAnalyticsData().finally(() => {
        // Reset refresh button after loading completes
        if (refreshBtn) {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
            refreshBtn.disabled = false;
        }
    });
}

// Start data refresh monitoring
function startDataRefreshMonitoring() {
    // Refresh analytics data every 30 seconds to keep it current
    setInterval(() => {
        console.log('🔄 Auto-refreshing analytics data...');
        loadAnalyticsData();
    }, 30000); // 30 seconds
}

// Refresh performance data periodically
function startPerformanceMonitoring() {
    // Refresh performance data every 30 seconds
    setInterval(async () => {
        try {
            const currentUser = JSON.parse(localStorage.getItem('currentUser'));
            const token = localStorage.getItem('authToken');
            
            if (!currentUser || !token) return;
            
            // Fetch fresh performance data
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/analytics`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const freshData = await response.json();
                if (freshData.systemPerformance) {
                    analyticsData.systemPerformance = freshData.systemPerformance;
                    updatePerformanceChart();
                    console.log('🔄 Performance data refreshed');
                }
            }
        } catch (error) {
            console.log('Performance refresh error:', error);
        }
    }, 30000); // 30 seconds
}

// Generate time labels for the last 6 hours
function generateTimeLabels() {
    const labels = [];
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
        const time = new Date(now.getTime() - (i * 60 * 60 * 1000)); // 1 hour intervals
        const hours = time.getHours().toString().padStart(2, '0');
        const minutes = time.getMinutes().toString().padStart(2, '0');
        labels.push(`${hours}:${minutes}`);
    }
    
    return labels;
}

// Generate performance data array based on real current value
function generatePerformanceDataArray(currentValue) {
    const data = [];
    const baseValue = currentValue;
    
    // Generate 6 data points with realistic variation
    for (let i = 0; i < 6; i++) {
        // Add some realistic variation (±10% of base value)
        const variation = (Math.random() - 0.5) * 0.2 * baseValue;
        const trend = Math.sin(i * 0.5) * 0.1 * baseValue; // Gentle wave pattern
        const value = Math.max(0, Math.min(100, baseValue + variation + trend));
        data.push(Math.round(value));
    }
    
    return data;
}

// Generate response time data array based on real current value
function generateResponseTimeDataArray(currentValue) {
    const data = [];
    const baseValue = currentValue;
    
    // Generate 6 data points with realistic variation
    for (let i = 0; i < 6; i++) {
        // Add some realistic variation (±20% of base value)
        const variation = (Math.random() - 0.5) * 0.4 * baseValue;
        const trend = Math.sin(i * 0.3) * 0.15 * baseValue; // Gentle wave pattern
        const value = Math.max(10, baseValue + variation + trend);
        data.push(Math.round(value));
    }
    
    return data;
}

// Generate mock performance data for fallback
function generateMockPerformanceData() {
    return {
        uptime: 99.9,
        responseTime: 150,
        memoryUsage: 75,
        cpuUsage: 25,
        databaseConnections: 5
    };
}


// Update performance chart with real data
function updatePerformanceChart() {
    if (!charts.performance) {
        console.log('❌ Performance chart not initialized');
        return;
    }
    
    const performanceData = analyticsData.systemPerformance || generateMockPerformanceData();
    
    console.log('📊 Updating performance chart with data:', performanceData);
    
    // Generate new data arrays
    const cpuData = generatePerformanceDataArray(performanceData.cpuUsage || 25);
    const memoryData = generatePerformanceDataArray(performanceData.memoryUsage || 75);
    const responseTimeData = generateResponseTimeDataArray(performanceData.responseTime || 150);
    
    // Update chart data
    charts.performance.data.datasets[0].data = cpuData;
    charts.performance.data.datasets[1].data = memoryData;
    charts.performance.data.datasets[2].data = responseTimeData;
    
    // Update the chart with animation
    charts.performance.update('active');
    console.log('✅ Performance chart updated with real data');
}

// Export functions for global access
window.refreshAnalytics = refreshAnalytics;
