class StudentDashboard {
    constructor() {
        this.currentUser = null;
        this.progressData = null;
        this.assessments = [];
        this.appointments = [];
        this.psychologist = null;
        
        this.init();
    }

    async init() {
        console.log('Student dashboard initializing...');
        
        // Check authentication
        if (!this.checkAuth()) {
            return;
        }

        // Update user info
        this.updateUserInfo();
        
        // Load all dashboard data
        await this.loadDashboardData();
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('Student dashboard initialized successfully');
    }

    checkAuth() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        const token = localStorage.getItem('authToken');
        
        if (!this.currentUser.id || !token) {
            console.log('No user or token found, redirecting to login');
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
            return false;
        }

        // Verify token is valid (basic check)
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const currentTime = Date.now() / 1000;
            
            if (payload.exp < currentTime) {
                console.log('Token expired, redirecting to login');
                localStorage.removeItem('currentUser');
                localStorage.removeItem('authToken');
                window.location.href = 'login.html';
                return false;
            }
        } catch (error) {
            console.log('Invalid token, redirecting to login');
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
            return false;
        }

        return true;
    }

    updateUserInfo() {
        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Student';
        
        // Update desktop navigation
    const userNameElement = document.getElementById('userName');
    const welcomeNameElement = document.getElementById('welcomeName');
    if (userNameElement) userNameElement.textContent = fullName;
    if (welcomeNameElement) welcomeNameElement.textContent = fullName;

        // Update mobile navigation
    const mobileUserName = document.getElementById('mobileUserName');
    if (mobileUserName) mobileUserName.textContent = fullName;
    }

    async loadDashboardData() {
        try {
            // Load all data in parallel
            const [progressData, assessments, appointments, psychologist] = await Promise.all([
                this.loadProgressData(),
                this.loadAssessments(),
                this.loadAppointments(),
                this.loadPsychologistInfo()
            ]);

            // Update dashboard with loaded data
            this.updateDashboard(progressData, assessments, appointments, psychologist);
            
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showError('Failed to load dashboard data');
        }
    }

    async loadProgressData() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/assessments/student/progress`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to load progress data: ${response.status}`);
            }

            const data = await response.json();
            this.progressData = data;
            return data;
        } catch (error) {
            console.error('Error loading progress data:', error);
            return null;
        }
    }

    async loadAssessments() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/assessments/student/pending`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
            if (!response.ok) {
                throw new Error(`Failed to load assessments: ${response.status}`);
            }

            const assessments = await response.json();
            this.assessments = assessments;
            return assessments;
        } catch (error) {
            console.error('Error loading assessments:', error);
            return [];
        }
    }

    async loadAppointments() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/student`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to load appointments: ${response.status}`);
            }

            const appointments = await response.json();
            this.appointments = appointments;
            return appointments;
    } catch (error) {
            console.error('Error loading appointments:', error);
            return [];
        }
    }

    async loadPsychologistInfo() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/student/psychologist/${this.currentUser.id}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to load psychologist info: ${response.status}`);
            }

            const data = await response.json();
            this.psychologist = data.psychologist;
            return data.psychologist;
        } catch (error) {
            console.error('Error loading psychologist info:', error);
            // Don't show error notifications for missing psychologist - this is normal for new students
            return null;
        }
    }

    updateDashboard(progressData, assessments, appointments, psychologist) {
        // Update mental health score
        this.updateMentalHealthScore(progressData);
        
        // Update stats overview
        this.updateStatsOverview(progressData, assessments, appointments);
        
        // Update progress chart
        this.updateProgressChart(progressData);
        
        // Update risk distribution
        this.updateRiskDistribution(progressData);
        
        // Update recent assessments
        this.updateRecentAssessments(assessments);
        
        // Update psychologist info
        this.updatePsychologistInfo(psychologist);
        
        // Update upcoming appointments
        this.updateUpcomingAppointments(appointments);
    }

    updateMentalHealthScore(progressData) {
        const overallScore = progressData?.analytics?.overallScore || 0;
        const scoreElement = document.getElementById('overallScore');
        const trendElement = document.getElementById('scoreTrend');
        const descriptionElement = document.getElementById('scoreDescription');
        const welcomeMessageElement = document.getElementById('welcomeMessage');

        if (scoreElement) {
            scoreElement.textContent = overallScore;
        }

        // Update trend indicator
        if (trendElement) {
            const trendIcon = trendElement.querySelector('i');
            const trendText = trendElement.querySelector('span');
            
            if (overallScore >= 80) {
                trendIcon.className = 'fas fa-arrow-up';
                trendText.textContent = 'Excellent';
                trendIcon.style.color = '#10b981';
            } else if (overallScore >= 60) {
                trendIcon.className = 'fas fa-arrow-up';
                trendText.textContent = 'Good';
                trendIcon.style.color = '#10b981';
            } else if (overallScore >= 40) {
                trendIcon.className = 'fas fa-minus';
                trendText.textContent = 'Stable';
                trendIcon.style.color = '#f59e0b';
            } else {
                trendIcon.className = 'fas fa-arrow-down';
                trendText.textContent = 'Needs Attention';
                trendIcon.style.color = '#ef4444';
            }
        }

        // Update description
        if (descriptionElement) {
            const assessmentCount = progressData?.assessments?.length || 0;
            descriptionElement.textContent = `Based on ${assessmentCount} completed assessment${assessmentCount !== 1 ? 's' : ''}`;
        }

        // Update welcome message based on score
        if (welcomeMessageElement) {
            if (overallScore >= 80) {
                welcomeMessageElement.textContent = "You're doing great! Keep up the excellent work.";
            } else if (overallScore >= 60) {
                welcomeMessageElement.textContent = "You're making good progress. How are you feeling today?";
            } else if (overallScore >= 40) {
                welcomeMessageElement.textContent = "How are you feeling today? Remember, we're here to support you.";
            } else {
                welcomeMessageElement.textContent = "How are you feeling today? We're here to help you through this.";
            }
        }
    }

    updateStatsOverview(progressData, assessments, appointments) {
        const totalAssessments = progressData?.assessments?.length || 0;
        const reviewedAssessments = progressData?.analytics?.riskDistribution ? 
            Object.values(progressData.analytics.riskDistribution).reduce((sum, count) => sum + count, 0) - (progressData.analytics.riskDistribution.pending || 0) : 0;
        const upcomingAppointments = appointments?.filter(apt => {
            const appointmentDateTime = new Date(`${apt.date}T${apt.time}`);
            return appointmentDateTime > new Date() && (apt.status === 'scheduled' || apt.status === 'confirmed');
        }).length || 0;
        
        // Calculate improvement rate (simplified)
        const improvementRate = this.calculateImprovementRate(progressData);

        // Update stat cards
        this.updateStatCard('totalAssessments', totalAssessments);
        this.updateStatCard('reviewedAssessments', reviewedAssessments);
        this.updateStatCard('upcomingAppointments', upcomingAppointments);
        this.updateStatCard('improvementRate', `${improvementRate}%`);
    }

    updateStatCard(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    calculateImprovementRate(progressData) {
        if (!progressData?.assessments || progressData.assessments.length < 2) {
            return 0;
        }

        const scores = progressData.assessments.map(assessment => {
            const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
            const riskLevelScores = {
                'no_risk': 100,
                'low': 85,
                'moderate': 65,
                'high': 40,
                'critical': 20
            };
            return riskLevelScores[riskLevel] || 50;
        });

        if (scores.length < 2) return 0;

        const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
        const secondHalf = scores.slice(Math.floor(scores.length / 2));

        const firstAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;

        return Math.round(((secondAvg - firstAvg) / firstAvg) * 100);
    }

    updateProgressChart(progressData) {
        const chartContainer = document.getElementById('progressChart');
        if (!chartContainer || !progressData?.assessments) return;

        const assessments = progressData.assessments.slice(-6); // Last 6 assessments
        
        if (assessments.length === 0) {
            chartContainer.innerHTML = `
                <div class="chart-placeholder">
                    <i class="fas fa-chart-line"></i>
                    <p>No assessment data available</p>
                </div>
            `;
            return;
        }

        // Create simple chart
        const chartHtml = this.createProgressChart(assessments);
        chartContainer.innerHTML = chartHtml;
    }

    createProgressChart(assessments) {
        const maxScore = 100;
        const chartHeight = 200;
        
        let chartHtml = '<div class="progress-chart-svg">';
        
        assessments.forEach((assessment, index) => {
            const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
            const riskLevelScores = {
                'no_risk': 100,
                'low': 85,
                'moderate': 65,
                'high': 40,
                'critical': 20
            };
            const score = riskLevelScores[riskLevel] || 50;
            
            const barHeight = (score / maxScore) * chartHeight;
            const x = (index / (assessments.length - 1)) * 300;
            const y = chartHeight - barHeight;
            
            const date = new Date(assessment.completedAt).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
            });
            
            chartHtml += `
                <div class="chart-bar" style="left: ${x}px; height: ${barHeight}px; bottom: 0;">
                    <div class="bar-value">${score}</div>
                    <div class="bar-date">${date}</div>
        </div>
    `;
        });
        
        chartHtml += '</div>';
        
        // Add CSS for the chart
        chartHtml += `
            <style>
                .progress-chart-svg {
                    position: relative;
                    height: 200px;
                    width: 100%;
                    border-bottom: 2px solid #e2e8f0;
                    border-left: 2px solid #e2e8f0;
                }
                .chart-bar {
                    position: absolute;
                    width: 40px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 4px 4px 0 0;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: flex-end;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }
                .chart-bar:hover {
                    background: linear-gradient(135deg, #5a67d8, #6b46c1);
                    transform: scale(1.05);
                }
                .bar-value {
                    position: absolute;
                    top: -25px;
                        font-size: 0.8rem;
                        font-weight: 600;
                    color: #2d3748;
                }
                .bar-date {
                    position: absolute;
                    bottom: -20px;
                    font-size: 0.7rem;
                    color: #718096;
                    white-space: nowrap;
                }
            </style>
        `;
        
        return chartHtml;
    }

    updateRiskDistribution(progressData) {
        const distribution = progressData?.analytics?.riskDistribution || {
            no_risk: 0, low: 0, moderate: 0, high: 0, critical: 0, pending: 0
        };

        this.updateRiskCount('noRiskCount', distribution.no_risk);
        this.updateRiskCount('lowRiskCount', distribution.low);
        this.updateRiskCount('moderateRiskCount', distribution.moderate);
        this.updateRiskCount('highRiskCount', distribution.high);
        this.updateRiskCount('criticalRiskCount', distribution.critical);
    }

    updateRiskCount(elementId, count) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = count;
        }
    }

    updateRecentAssessments(assessments) {
        const container = document.getElementById('recentAssessmentList');
        if (!container) return;

        if (!assessments || assessments.length === 0) {
            container.innerHTML = '<div class="no-assessments">No recent assessments</div>';
            return;
        }

        const recentAssessments = assessments.slice(0, 3); // Show only 3 most recent
        
        let html = '';
        recentAssessments.forEach(assessment => {
            const dueDate = assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date';
            const isOverdue = assessment.dueDate && new Date(assessment.dueDate) < new Date();
            const status = assessment.status === 'completed' ? 'Completed' : 'Pending';
            const statusClass = assessment.status === 'completed' ? 'completed' : 'pending';
            
            html += `
                <div class="assessment-item">
                    <div class="assessment-info">
                        <div class="assessment-title">${assessment.title}</div>
                        <div class="assessment-psychologist">Assigned by: ${assessment.psychologist ? 
                            `${assessment.psychologist.firstName} ${assessment.psychologist.lastName}` : 'Unknown'}</div>
                        <div class="assessment-due ${isOverdue ? 'overdue' : ''}">Due: ${dueDate}</div>
                        <div class="assessment-status ${statusClass}">${status}</div>
                    </div>
                    ${assessment.status !== 'completed' ? 
                        `<button class="action-btn small" onclick="takeAssessment(${assessment.id})">
                            <i class="fas fa-play"></i>
                            Take Assessment
                        </button>` : 
                        `<span class="completed-badge">✓ Completed</span>`
                    }
            </div>
        `;
    });

        container.innerHTML = html;
    }

    updatePsychologistInfo(psychologist) {
        console.log('Updating psychologist info:', psychologist);
        const nameElement = document.getElementById('psychologistName');
        const specialtyElement = document.getElementById('psychologistSpecialty');

        if (psychologist) {
            console.log('Psychologist found:', psychologist.firstName, psychologist.lastName);
            if (nameElement) {
                nameElement.textContent = `${psychologist.firstName} ${psychologist.lastName}`;
            }
            if (specialtyElement) {
                specialtyElement.textContent = psychologist.specialty || 'Mental Health Professional';
            }
        } else {
            console.log('No psychologist data received');
            if (nameElement) {
                nameElement.textContent = 'No psychologist assigned';
            }
            if (specialtyElement) {
                specialtyElement.textContent = 'Contact support for assignment';
            }
        }
    }

    updateUpcomingAppointments(appointments) {
        console.log('Updating upcoming appointments:', appointments);
        const container = document.getElementById('upcomingAppointmentsList');
        if (!container) return;

        if (!appointments || appointments.length === 0) {
            container.innerHTML = '<div class="no-appointments">No upcoming appointments</div>';
            return;
        }

        // Create appointment date from date and time fields
        const upcomingAppointments = appointments
            .map(apt => {
                // Combine date and time into a single datetime
                const appointmentDateTime = new Date(`${apt.date}T${apt.time}`);
                return { ...apt, appointmentDateTime };
            })
            .filter(apt => {
                // Only show confirmed and scheduled appointments that are in the future
                return apt.appointmentDateTime > new Date() && 
                       (apt.status === 'scheduled' || apt.status === 'confirmed');
            })
            .sort((a, b) => a.appointmentDateTime - b.appointmentDateTime)
            .slice(0, 3); // Show only 3 upcoming

        if (upcomingAppointments.length === 0) {
            container.innerHTML = '<div class="no-appointments">No upcoming appointments</div>';
            return;
        }

        let html = '';
        upcomingAppointments.forEach(appointment => {
            const date = appointment.appointmentDateTime.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit'
            });
            
            // Format status for display
            const statusText = appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('_', ' ');
            const statusClass = appointment.status.toLowerCase();
            
            // Format appointment type for display
            const typeText = appointment.type ? appointment.type.charAt(0).toUpperCase() + appointment.type.slice(1).replace('_', ' ') : 'Session';
            const locationText = appointment.location ? appointment.location.charAt(0).toUpperCase() + appointment.location.slice(1).replace('_', ' ') : '';
            
            html += `
                <div class="appointment-item">
                    <div class="appointment-info">
                        <h4>${typeText} with ${appointment.psychologist ? 
                            `${appointment.psychologist.firstName} ${appointment.psychologist.lastName}` : 'Psychologist'}</h4>
                        <div class="appointment-date">${date}</div>
                        ${locationText ? `<div class="appointment-location">${locationText}</div>` : ''}
                    </div>
                    <div class="appointment-status ${statusClass}">${statusText}</div>
                </div>
            `;
        });

        container.innerHTML = html;
    }

    setupEventListeners() {
        // Logout buttons
        const logoutBtn = document.getElementById('logoutBtn');
        const mobileLogoutBtn = document.getElementById('mobileSidebarLogoutBtn');
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
        
        if (mobileLogoutBtn) {
            mobileLogoutBtn.addEventListener('click', () => this.logout());
        }

        // Assessment button
        const viewAssessmentsBtn = document.getElementById('viewAssessmentsBtn');
        if (viewAssessmentsBtn) {
            viewAssessmentsBtn.addEventListener('click', () => {
                window.location.href = 'take-assessment.html';
            });
        }
    }

    logout() {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
    }

    showError(message) {
        console.error(message);
        // You could add a toast notification here
    }
}

// Global functions for backward compatibility
window.takeAssessment = function(assessmentId) {
    window.open(`take-assessment.html?id=${assessmentId}`, '_blank');
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new StudentDashboard();
});