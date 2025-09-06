class PsychologistDashboard {
    constructor() {
        this.currentUser = null;
        this.socket = null;
        this.currentCall = null;
        this.callTimer = null;
        this.callTimeout = null;
        
        this.initializeElements();
        this.checkAuthentication();
        this.setupEventListeners();
        this.connectToWebSocket();
        this.loadDashboardData();
    }

    initializeElements() {
        this.userName = document.getElementById('userName');
        this.mobileUserName = document.getElementById('mobileUserName');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        this.welcomeName = document.getElementById('welcomeName');
        
        // Call popup elements
        // Call functionality is now handled by call-notifications.js
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser || this.currentUser.role !== 'psychologist') {
            window.location.href = 'login.html';
            return;
        }

        // Set user name in navbar
        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `Dr. ${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Dr. Psychologist';
        this.userName.textContent = fullName;
        this.mobileUserName.textContent = fullName;
        this.welcomeName.textContent = this.currentUser.firstName || 'Dr. Psychologist';
    }

    connectToWebSocket() {
        this.socket = io('http://localhost:5000');
        
        this.socket.on('connect', () => {
            console.log('Psychologist WebSocket connected');
            
            // Join as psychologist
            const joinData = {
                userId: this.currentUser.id,
                userType: 'psychologist',
                name: `${this.currentUser.firstName} ${this.currentUser.lastName}`
            };
            console.log('🔍 Debug - Psychologist joining with data:', joinData);
            this.socket.emit('join', joinData);
        });
        
        this.socket.on('joined', (data) => {
            console.log('Psychologist joined WebSocket:', data);
            console.log('🔍 Debug - Psychologist user ID:', this.currentUser.id);
            console.log('🔍 Debug - Expected rooms: psychologist, psychologist_' + this.currentUser.id);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Psychologist WebSocket disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('WebSocket connection error:', error);
        });

        // Call notifications are now handled by call-notifications.js
    }

    setupEventListeners() {
        this.logoutBtn.addEventListener('click', () => this.logout());
        this.mobileLogoutBtn.addEventListener('click', () => this.logout());
        
        // Call functionality is now handled by call-notifications.js
    }

    async loadDashboardData() {
        try {
            console.log('Loading psychologist dashboard data...');
            // Load all data from the single dashboard stats endpoint
            await this.loadStatsOverview();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    async loadStatsOverview() {
        try {
            const response = await fetch('http://localhost:5000/api/assessments/psychologist/dashboard-stats', {
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.updateStatsOverview(data.stats);
                    this.updatePatientCareScore(data.patientCareScore);
                    this.updateRecentPatients(data.recentPatients);
                    this.updateUpcomingAppointments(data.upcomingAppointmentsList);
                    this.updateAssessmentsToReview(data.assessmentsToReview);
                    this.updateRiskDistribution(data.riskDistribution);
                } else {
                    console.error('Failed to load stats overview:', data.error);
                    this.setDefaultValues();
                }
            } else {
                console.error('Failed to load stats overview');
                this.setDefaultValues();
            }
        } catch (error) {
            console.error('Error loading stats overview:', error);
            this.setDefaultValues();
        }
    }

    updateStatsOverview(data) {
        // Update welcome section stats
        const totalPatientsEl = document.getElementById('totalPatients');
        const pendingReviewsEl = document.getElementById('pendingReviews');
        
        if (totalPatientsEl) totalPatientsEl.textContent = data.totalPatients || 0;
        if (pendingReviewsEl) pendingReviewsEl.textContent = data.pendingAssessments || 0;

        // Update stats overview cards
        const statsTotalPatientsEl = document.getElementById('statsTotalPatients');
        const statsUpcomingAppointmentsEl = document.getElementById('statsUpcomingAppointments');
        const statsPendingAssessmentsEl = document.getElementById('statsPendingAssessments');
        const statsCompletedReviewsEl = document.getElementById('statsCompletedReviews');
        
        if (statsTotalPatientsEl) statsTotalPatientsEl.textContent = data.totalPatients || 0;
        if (statsUpcomingAppointmentsEl) statsUpcomingAppointmentsEl.textContent = data.upcomingAppointments || 0;
        if (statsPendingAssessmentsEl) statsPendingAssessmentsEl.textContent = data.pendingAssessments || 0;
        if (statsCompletedReviewsEl) statsCompletedReviewsEl.textContent = data.completedReviews || 0;
    }

    updatePatientCareScore(scoreData) {
        const scoreElement = document.getElementById('overallScore');
        const trendElement = document.getElementById('scoreTrend');
        const descriptionElement = document.getElementById('scoreDescription');
        
        if (scoreElement) {
            scoreElement.textContent = scoreData.score || '--';
        }
        
        if (trendElement) {
            const trendIcon = trendElement.querySelector('i');
            const trendText = trendElement.querySelector('span');
            
            if (trendIcon && trendText) {
                if (scoreData.trend === 'improving') {
                    trendIcon.className = 'fas fa-arrow-up';
                    trendText.textContent = 'Active';
                } else if (scoreData.trend === 'declining') {
                    trendIcon.className = 'fas fa-arrow-down';
                    trendText.textContent = 'Needs Attention';
                } else {
                    trendIcon.className = 'fas fa-minus';
                    trendText.textContent = 'Stable';
                }
            }
        }
        
        if (descriptionElement) {
            descriptionElement.textContent = scoreData.description || 'Based on your patient management';
        }
    }

    updateRiskDistribution(riskData) {
        // Update risk distribution in progress analytics
        const noRiskCount = document.getElementById('noRiskCount');
        const lowRiskCount = document.getElementById('lowRiskCount');
        const moderateRiskCount = document.getElementById('moderateRiskCount');
        const highRiskCount = document.getElementById('highRiskCount');
        const criticalRiskCount = document.getElementById('criticalRiskCount');
        
        if (noRiskCount) noRiskCount.textContent = riskData.no_risk || 0;
        if (lowRiskCount) lowRiskCount.textContent = riskData.low || 0;
        if (moderateRiskCount) moderateRiskCount.textContent = riskData.moderate || 0;
        if (highRiskCount) highRiskCount.textContent = riskData.high || 0;
        if (criticalRiskCount) criticalRiskCount.textContent = riskData.critical || 0;
    }

    setDefaultValues() {
        this.updateStatsOverview({
            totalPatients: 0,
            upcomingAppointments: 0,
            pendingAssessments: 0,
            completedReviews: 0
        });
        
        this.updatePatientCareScore({
            score: 0,
            trend: 'stable',
            description: 'No data available'
        });
        
        this.updateRecentPatients([]);
        this.updateUpcomingAppointments([]);
        this.updateAssessmentsToReview([]);
        this.updateRiskDistribution({
            no_risk: 0,
            low: 0,
            moderate: 0,
            high: 0,
            critical: 0
        });
    }

    async loadRecentPatients() {
        try {
            const response = await fetch('http://localhost:5000/api/psychologist/patients', {
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.updateRecentPatients(data.patients || []);
            } else {
                console.error('Failed to load recent patients');
                this.updateRecentPatients([]);
            }
        } catch (error) {
            console.error('Error loading recent patients:', error);
            this.updateRecentPatients([]);
        }
    }

    updateRecentPatients(patients) {
        const container = document.getElementById('recentPatientsList');
        
        if (!container) return;
        
        if (!patients || patients.length === 0) {
            container.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-users"></i>
                    <h3>No patients yet</h3>
                    <p>Start by adding your first patient</p>
                </div>
            `;
            return;
        }

        // Show only recent 5 patients
        const recentPatients = patients.slice(0, 5);
        
        container.innerHTML = recentPatients.map(patient => `
            <div class="patient-item">
                <div class="patient-info">
                    <div class="patient-avatar">
                        ${patient.firstName ? patient.firstName.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div class="patient-details">
                        <h4>${patient.firstName} ${patient.lastName}</h4>
                        <p>Last session: ${this.formatDate(patient.lastSessionDate)}</p>
                    </div>
                </div>
                <div class="patient-actions">
                    <button class="btn-small btn-primary" onclick="window.location.href='patients.html'">View</button>
                </div>
            </div>
        `).join('');
    }

    async loadUpcomingAppointments() {
        try {
            const response = await fetch('http://localhost:5000/api/appointments/psychologist', {
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.updateUpcomingAppointments(data.appointments || []);
            } else {
                console.error('Failed to load upcoming appointments');
                this.updateUpcomingAppointments([]);
            }
        } catch (error) {
            console.error('Error loading upcoming appointments:', error);
            this.updateUpcomingAppointments([]);
        }
    }

    updateUpcomingAppointments(appointments) {
        const container = document.getElementById('upcomingAppointmentsList');
        
        if (!container) return;
        
        // Filter for upcoming appointments (scheduled or confirmed)
        const now = new Date();
        const upcomingAppointments = (appointments || []).filter(apt => {
            const appointmentDate = new Date(`${apt.date}T${apt.time}`);
            return appointmentDate > now && (apt.status === 'scheduled' || apt.status === 'confirmed');
        }).slice(0, 5);

        // Debug: Log appointment data structure
        console.log('Upcoming appointments data:', upcomingAppointments);

        if (upcomingAppointments.length === 0) {
            // Show sample data for testing if no real appointments exist
            const sampleAppointments = [
                {
                    id: 'sample-1',
                    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    time: '10:00:00',
                    status: 'scheduled',
                    student: {
                        firstName: 'John',
                        lastName: 'Doe'
                    },
                    location: 'Video Call',
                    notes: 'Follow-up session'
                },
                {
                    id: 'sample-2',
                    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    time: '14:30:00',
                    status: 'confirmed',
                    student: {
                        firstName: 'Jane',
                        lastName: 'Smith'
                    },
                    location: 'Office Room 101',
                    notes: 'Initial consultation'
                }
            ];

            // Use sample data for demonstration
            const appointmentsToShow = sampleAppointments;
            
            container.innerHTML = appointmentsToShow.map(apt => {
                const appointmentDate = new Date(`${apt.date}T${apt.time}`);
                const now = new Date();
                const isToday = appointmentDate.toDateString() === now.toDateString();
                const isUrgent = this.isUrgentAppointment(appointmentDate, apt.status);
                const urgencyLevel = this.getUrgencyLevel(appointmentDate, apt.status);
                
                // Get student name from the student object
                const studentName = apt.student ? 
                    `${apt.student.firstName || ''} ${apt.student.lastName || ''}`.trim() : 
                    'Student';
                const studentInitial = studentName.charAt(0).toUpperCase();
                
                return `
                    <div class="appointment-item ${isUrgent ? 'urgent' : ''} ${isToday ? 'today' : ''}">
                        <div class="appointment-avatar">
                            ${studentInitial}
                        </div>
                        <div class="appointment-content">
                            <div class="appointment-info">
                                <div class="student-info">
                                    <h4 class="student-name">${studentName}</h4>
                                    <div class="student-identifier">
                                        <i class="fas fa-user"></i>
                                        <span>Student Session</span>
                                    </div>
                                </div>
                                <div class="appointment-details">
                                    <div class="appointment-time">
                                        <i class="fas fa-clock"></i>
                                        ${this.formatDateTime(apt.date, apt.time)}
                                    </div>
                                    <div class="appointment-location">
                                        <i class="fas fa-map-marker-alt"></i>
                                        ${apt.location || 'Video Call'}
                                    </div>
                                    ${apt.notes ? `<div class="appointment-notes">${apt.notes}</div>` : ''}
                                </div>
                            </div>
                            <div class="appointment-actions">
                                <span class="appointment-status ${apt.status}">${this.formatStatus(apt.status)}</span>
                                <div class="appointment-urgency ${urgencyLevel}">${this.getUrgencyText(urgencyLevel)}</div>
                                <button class="btn-small btn-primary" onclick="window.location.href='psychologist-appointments.html?id=${apt.id}'" title="View Details">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            // Add a note that this is sample data
            container.innerHTML += `
                <div style="text-align: center; margin-top: 1rem; padding: 0.5rem; background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 0.5rem; font-size: 0.875rem; color: #0369a1;">
                    <i class="fas fa-info-circle"></i> Sample data shown - No real appointments found
                </div>
            `;
            return;
        }

        // Update count badge
        const countBadge = document.getElementById('upcomingCount');
        if (countBadge) {
            countBadge.textContent = upcomingAppointments.length;
        }

        container.innerHTML = upcomingAppointments.map(apt => {
            const appointmentDate = new Date(`${apt.date}T${apt.time}`);
            const now = new Date();
            const isToday = appointmentDate.toDateString() === now.toDateString();
            const isUrgent = this.isUrgentAppointment(appointmentDate, apt.status);
            const urgencyLevel = this.getUrgencyLevel(appointmentDate, apt.status);
            
            // Get student name from the student object
            const studentName = apt.student ? 
                `${apt.student.firstName || ''} ${apt.student.lastName || ''}`.trim() : 
                'Student';
            const studentInitial = studentName.charAt(0).toUpperCase();
            
            return `
                <div class="appointment-item ${isUrgent ? 'urgent' : ''} ${isToday ? 'today' : ''}">
                    <div class="appointment-avatar">
                        ${studentInitial}
                    </div>
                    <div class="appointment-content">
                <div class="appointment-info">
                            <div class="student-info">
                                <h4 class="student-name">${studentName}</h4>
                                <div class="student-identifier">
                                    <i class="fas fa-user"></i>
                                    <span>Student Session</span>
                                </div>
                            </div>
                            <div class="appointment-details">
                                <div class="appointment-time">
                                    <i class="fas fa-clock"></i>
                                    ${this.formatDateTime(apt.date, apt.time)}
                                </div>
                                <div class="appointment-location">
                                    <i class="fas fa-map-marker-alt"></i>
                                    ${apt.location || 'Video Call'}
                                </div>
                                ${apt.notes ? `<div class="appointment-notes">${apt.notes}</div>` : ''}
                            </div>
                </div>
                <div class="appointment-actions">
                    <span class="appointment-status ${apt.status}">${this.formatStatus(apt.status)}</span>
                            <div class="appointment-urgency ${urgencyLevel}">${this.getUrgencyText(urgencyLevel)}</div>
                            <button class="btn-small btn-primary" onclick="window.location.href='psychologist-appointments.html?id=${apt.id}'" title="View Details">
                                <i class="fas fa-eye"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async loadAssessmentsToReview() {
        try {
            const response = await fetch('http://localhost:5000/api/assessments/psychologist/pending-reviews', {
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.updateAssessmentsToReview(data.assessments || []);
            } else {
                console.error('Failed to load assessments to review');
                this.updateAssessmentsToReview([]);
            }
        } catch (error) {
            console.error('Error loading assessments to review:', error);
            this.updateAssessmentsToReview([]);
        }
    }

    updateAssessmentsToReview(assessments) {
        const container = document.getElementById('assessmentsReviewList');
        
        if (!container) return;
        
        if (!assessments || assessments.length === 0) {
            container.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-clipboard-check"></i>
                    <h3>No pending reviews</h3>
                    <p>Completed assessments will appear here</p>
                </div>
            `;
            return;
        }

        // Show only recent 5 assessments
        const recentAssessments = assessments.slice(0, 5);
        
        container.innerHTML = recentAssessments.map(assessment => `
            <div class="assessment-item">
                <div class="assessment-info">
                    <h4>${assessment.title || 'Assessment'}</h4>
                    <p>Student: ${assessment.studentName || 'Unknown'} • ${this.formatDate(assessment.completedAt)}</p>
                </div>
                <div class="assessment-actions">
                    <span class="assessment-priority ${this.getPriorityClass(assessment.priority)}">${assessment.priority || 'Medium'}</span>
                    <button class="btn-small btn-primary" onclick="window.location.href='review-assessment.html?id=${assessment.id}'">Review</button>
                </div>
            </div>
        `).join('');
    }

    async loadProgressAnalytics() {
        try {
            const response = await fetch('http://localhost:5000/api/psychologist/analytics', {
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.updateProgressAnalytics(data);
            } else {
                console.error('Failed to load progress analytics');
                this.updateProgressAnalytics({
                    avgResponseTime: 0,
                    patientSatisfaction: 0
                });
            }
        } catch (error) {
            console.error('Error loading progress analytics:', error);
            this.updateProgressAnalytics({
                avgResponseTime: 0,
                patientSatisfaction: 0
            });
        }
    }

    updateProgressAnalytics(data) {
        document.getElementById('avgResponseTime').textContent = data.avgResponseTime || 0;
        document.getElementById('patientSatisfaction').textContent = `${data.patientSatisfaction || 0}%`;
    }

    // Utility functions
    formatDate(dateString) {
        if (!dateString) return 'Never';
        
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return 'Never';
            
            const now = new Date();
            const diffTime = Math.abs(now - date);
            
            // Calculate different time units
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const diffWeeks = Math.floor(diffDays / 7);
            const diffMonths = Math.floor(diffDays / 30);
            
            // Return appropriate time format
            if (diffMinutes < 1) return 'Just now';
            if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
            if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
            if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
            if (diffWeeks < 4) return `${diffWeeks} week${diffWeeks === 1 ? '' : 's'} ago`;
            if (diffMonths < 12) return `${diffMonths} month${diffMonths === 1 ? '' : 's'} ago`;
            
            // For very old dates, show the actual date
            return date.toLocaleDateString();
        } catch (error) {
            console.error('Error formatting date:', error);
            return 'Never';
        }
    }

    formatDateTime(dateString, timeString) {
        if (!dateString || !timeString) return 'TBD';
        const date = new Date(`${dateString}T${timeString}`);
        const now = new Date();
        const diffTime = date - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        let dayText = '';
        if (diffDays === 0) dayText = 'Today';
        else if (diffDays === 1) dayText = 'Tomorrow';
        else if (diffDays < 7) dayText = date.toLocaleDateString('en-US', { weekday: 'long' });
        else dayText = date.toLocaleDateString();
        
        const time = new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
        });
        
        return `${dayText}, ${time}`;
    }

    isUrgentAppointment(appointmentDate, status) {
        const now = new Date();
        const diffTime = appointmentDate - now;
        const diffHours = diffTime / (1000 * 60 * 60);
        
        // Urgent if appointment is within 2 hours and status is scheduled/confirmed
        return diffHours <= 2 && diffHours > 0 && ['scheduled', 'confirmed'].includes(status);
    }

    formatStatus(status) {
        if (!status) return 'Active';
        return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    }

    getStatusClass(status) {
        if (!status) return 'active';
        return status.toLowerCase();
    }

    getUrgencyLevel(appointmentDate, status) {
        const now = new Date();
        const diffTime = appointmentDate - now;
        const diffHours = diffTime / (1000 * 60 * 60);
        
        if (diffHours <= 1 && diffHours > 0) {
            return 'urgency-high';
        } else if (diffHours <= 4 && diffHours > 0) {
            return 'urgency-medium';
        } else {
            return 'urgency-low';
        }
    }

    getUrgencyText(urgencyLevel) {
        switch (urgencyLevel) {
            case 'urgency-high':
                return 'Urgent';
            case 'urgency-medium':
                return 'Soon';
            case 'urgency-low':
                return 'Scheduled';
            default:
                return 'Scheduled';
        }
    }

    formatStatus(status) {
        if (!status) return 'Unknown';
        return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
    }

    getPriorityClass(priority) {
        if (!priority) return 'priority-medium';
        const priorityLower = priority.toLowerCase();
        if (priorityLower.includes('high') || priorityLower.includes('urgent')) return 'priority-high';
        if (priorityLower.includes('low')) return 'priority-low';
        return 'priority-medium';
    }

    // Call functionality is now handled by call-notifications.js



    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    logout() {
        // Clear user data
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PsychologistDashboard();
});