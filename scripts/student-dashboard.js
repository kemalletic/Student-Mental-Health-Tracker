document.addEventListener('DOMContentLoaded', function() {
    console.log('Student dashboard loaded');
    
    // Check if user is logged in
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    console.log('Current user:', currentUser);
    
    if (!currentUser) {
        console.log('No user found, redirecting to login');
        window.location.href = 'login.html';
        return;
    }

    // Update user info in dashboard
    const userNameElement = document.getElementById('userName');
    const welcomeNameElement = document.getElementById('welcomeName');
    
    console.log('User name elements found:', { userNameElement, welcomeNameElement });
    
    // Use firstName and lastName to construct full name
    const fullName = currentUser.firstName && currentUser.lastName ? 
        `${currentUser.firstName} ${currentUser.lastName}` : 'Student';
    
    console.log('Full name:', fullName);
    
    if (userNameElement) userNameElement.textContent = fullName;
    if (welcomeNameElement) welcomeNameElement.textContent = fullName;

    // Mobile navigation elements
    const mobileNavToggle = document.querySelector('.dashboard-mobile-nav');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu.dashboard-mobile-nav');
    const mobileNavClose = document.querySelector('.mobile-nav-close');
    
    console.log('Mobile nav elements:', {
        toggle: mobileNavToggle,
        overlay: mobileNavOverlay,
        menu: mobileNavMenu,
        close: mobileNavClose
    });

    // Update mobile navigation user info
    const mobileUserName = document.getElementById('mobileUserName');
    if (mobileUserName) mobileUserName.textContent = fullName;

    // Handle logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
    });

    // Mobile navigation functionality
    if (mobileNavToggle) {
        console.log('Mobile nav toggle found:', mobileNavToggle);
        mobileNavToggle.addEventListener('click', function() {
            console.log('Mobile nav toggle clicked');
            mobileNavOverlay.classList.add('show');
            mobileNavMenu.classList.add('show');
        });
    } else {
        console.log('Mobile nav toggle NOT found');
    }

    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('show');
            mobileNavMenu.classList.remove('show');
        });
    }

    if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('show');
            mobileNavMenu.classList.remove('show');
        });
    }

    // Handle mobile logout
    const mobileLogoutBtn = document.getElementById('mobileSidebarLogoutBtn');
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }

    // Initialize mood chart
    initializeMoodChart();
    
    // Load assessments
    loadPendingAssessments();
    
    // Set up assessment button click handler
    const viewAssessmentsBtn = document.getElementById('viewAssessmentsBtn');
    if (viewAssessmentsBtn) {
        viewAssessmentsBtn.addEventListener('click', () => {
            window.location.href = 'take-assessment.html';
        });
    }
});

// Load pending assessments for the student dashboard
async function loadPendingAssessments() {
    try {
        console.log('Loading pending assessments...');
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!currentUser || !localStorage.getItem('authToken')) {
            console.error('No user or token found');
            return;
        }
        
        const response = await fetch('http://localhost:5000/api/assessments/student/pending', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const assessments = await response.json();
            displayPendingAssessments(assessments.slice(0, 3)); // Show only 3 most recent
        } else {
            console.error('Failed to load assessments');
            document.getElementById('assessmentList').innerHTML = '<div class="error">Failed to load assessments</div>';
        }
    } catch (error) {
        console.error('Error loading assessments:', error);
        document.getElementById('assessmentList').innerHTML = '<div class="error">Error loading assessments</div>';
    }
}

// Display pending assessments
function displayPendingAssessments(assessments) {
    const assessmentList = document.getElementById('assessmentList');
    
    if (!assessments || assessments.length === 0) {
        assessmentList.innerHTML = '<div class="no-assessments">No pending assessments</div>';
        return;
    }
    
    let html = '';
    assessments.forEach(assessment => {
        const dueDate = assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date';
        const isOverdue = assessment.dueDate && new Date(assessment.dueDate) < new Date();
        
        html += `
            <div class="assessment-item">
                <div class="assessment-info">
                    <div class="assessment-title">${assessment.title}</div>
                    <div class="assessment-psychologist">Assigned by: ${assessment.psychologist ? assessment.psychologist.firstName + ' ' + assessment.psychologist.lastName : 'Unknown'}</div>
                    <div class="assessment-due ${isOverdue ? 'overdue' : ''}">Due: ${dueDate}</div>
                </div>
                <button class="action-btn small" onclick="takeAssessment(${assessment.id})">
                    <i class="fas fa-play"></i>
                    Take Assessment
                </button>
            </div>
        `;
    });
    
    assessmentList.innerHTML = html;
}

// Take assessment function
function takeAssessment(assessmentId) {
    window.open(`take-assessment.html?id=${assessmentId}`, '_blank');
}

// Load and display assessments - Make sure it's globally available
window.loadAssessments = async function loadAssessments() {
    try {
        console.log('Loading assessments...');
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        console.log('Current user:', currentUser);
        if (!currentUser) {
            alert('Please log in to access assessments.');
            return;
        }
        
        const response = await fetch(`http://localhost:5000/api/assessments/student/pending`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
            }
        });

        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Response error:', errorText);
            throw new Error(`Failed to load assessments: ${response.status}`);
        }

        const assessments = await response.json();
        console.log('Assessments loaded:', assessments);
        
        if (assessments.length === 0) {
            alert('No assessments assigned to you at this time.');
            return;
        }

        // Show assessment selection
        showAssessmentSelection(assessments);

    } catch (error) {
        console.error('Error loading assessments:', error);
        alert('Failed to load assessments. Please try again. Error: ' + error.message);
    }
}

// Show assessment selection modal - Make sure it's globally available
window.showAssessmentSelection = function showAssessmentSelection(assessments) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
    `;

    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        padding: 2rem;
        border-radius: 1rem;
        max-width: 500px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
    `;

    let assessmentsHtml = `
        <h2 style="margin-bottom: 1rem; color: var(--text-primary, #2d3748);">Your Assessments</h2>
        <div style="margin-bottom: 1rem;">
            <p style="color: var(--text-secondary, #4a5568);">Select an assessment to take:</p>
        </div>
    `;

    assessments.forEach(assessment => {
        const status = assessment.status === 'completed' ? 'Completed' : 'Pending';
        const statusColor = assessment.status === 'completed' ? '#48bb78' : '#ed8936';
        
        assessmentsHtml += `
            <div style="
                border: 1px solid rgba(226, 232, 240, 0.6);
                border-radius: 0.75rem;
                padding: 1rem;
                margin-bottom: 1rem;
                background: rgba(248, 250, 252, 0.5);
            ">
                <h3 style="margin-bottom: 0.5rem; color: var(--text-primary, #2d3748);">${assessment.title}</h3>
                <p style="margin-bottom: 0.5rem; color: var(--text-secondary, #4a5568); font-size: 0.9rem;">
                    ${assessment.description || 'No description provided'}
                </p>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="
                        background: ${statusColor};
                        color: white;
                        padding: 0.25rem 0.75rem;
                        border-radius: 1rem;
                        font-size: 0.8rem;
                        font-weight: 600;
                    ">${status}</span>
                    ${assessment.status !== 'completed' ? 
                        `<button onclick="takeAssessment(${assessment.id})" style="
                            background: var(--primary-color, #4a6cf7);
                            color: white;
                            border: none;
                            padding: 0.5rem 1rem;
                            border-radius: 0.5rem;
                            cursor: pointer;
                            font-weight: 500;
                        ">Take Assessment</button>` : 
                        `<span style="color: var(--text-secondary, #4a5568); font-size: 0.9rem;">Already completed</span>`
                    }
                </div>
            </div>
        `;
    });

    assessmentsHtml += `
        <div style="text-align: center; margin-top: 1.5rem;">
            <button onclick="closeAssessmentModal()" style="
                background: rgba(74, 108, 247, 0.1);
                color: var(--primary-color, #4a6cf7);
                border: 2px solid var(--primary-color, #4a6cf7);
                padding: 0.75rem 1.5rem;
                border-radius: 0.75rem;
                cursor: pointer;
                font-weight: 600;
            ">Close</button>
        </div>
    `;

    modalContent.innerHTML = assessmentsHtml;
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
}

// Take assessment - Make sure it's globally available
window.takeAssessment = function takeAssessment(assessmentId) {
    window.open(`take-assessment.html?id=${assessmentId}`, '_blank');
}

// Close assessment modal - Make sure it's globally available
window.closeAssessmentModal = function closeAssessmentModal() {
    const modal = document.querySelector('div[style*="position: fixed"]');
    if (modal) {
        modal.remove();
    }
}

function initializeMoodChart() {
    const moodChart = document.querySelector('.mood-chart');
    if (!moodChart) return;

    // Sample mood data (1-5 scale, 5 being best mood)
    const moodData = [
        { day: 'Mon', mood: 4, color: '#4a6cf7' },
        { day: 'Tue', mood: 3, color: '#667eea' },
        { day: 'Wed', mood: 5, color: '#4a6cf7' },
        { day: 'Thu', mood: 4, color: '#667eea' },
        { day: 'Fri', mood: 2, color: '#8b5cf6' },
        { day: 'Sat', mood: 3, color: '#667eea' },
        { day: 'Sun', mood: 4, color: '#4a6cf7' }
    ];

    // Create mood chart visualization
    const chartContainer = document.createElement('div');
    chartContainer.className = 'mood-chart-container';
    
    moodData.forEach(data => {
        const barContainer = document.createElement('div');
        barContainer.className = 'mood-bar-container';
        
        const bar = document.createElement('div');
        bar.className = 'mood-bar';
        
        // Calculate bar height (minimum 30px, maximum 120px)
        const minHeight = 30;
        const maxHeight = 120;
        const barHeight = minHeight + (data.mood / 5) * (maxHeight - minHeight);
        bar.style.height = `${barHeight}px`;
        
        // Add mood indicator
        const moodIndicator = document.createElement('div');
        moodIndicator.className = 'mood-indicator';
        moodIndicator.textContent = data.mood;
        moodIndicator.style.cssText = `
            position: absolute;
            top: -25px;
            left: 50%;
            transform: translateX(-50%);
            background: ${data.color};
            color: white;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 2px 6px;
            border-radius: 10px;
            min-width: 20px;
            text-align: center;
        `;
        
        bar.appendChild(moodIndicator);
        
        const label = document.createElement('div');
        label.className = 'mood-label';
        label.textContent = data.day;
        
        barContainer.appendChild(bar);
        barContainer.appendChild(label);
        chartContainer.appendChild(barContainer);
    });

    moodChart.innerHTML = '';
    moodChart.appendChild(chartContainer);
} 