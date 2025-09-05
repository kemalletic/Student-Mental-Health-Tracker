class EnhancedProgressTracker {
    constructor() {
        this.currentUser = null;
        this.progressData = null;
        this.analytics = null;
        this.chart = null;
        
        this.initializeElements();
        this.checkAuthentication();
        this.loadProgressData();
    }

    initializeElements() {
        // Analytics overview elements
        this.currentScoreElement = document.getElementById('currentScore');
        this.improvementRateElement = document.getElementById('improvementRate');
        this.totalAssessmentsElement = document.getElementById('totalAssessments');
        this.reviewedAssessmentsElement = document.getElementById('reviewedAssessments');
        
        // Status card elements
        this.riskBadge = document.getElementById('riskBadge');
        this.currentScoreDisplay = document.getElementById('currentScoreDisplay');
        this.trendIndicator = document.getElementById('trendIndicator');
        
        // Content areas
        this.riskBars = document.getElementById('riskBars');
        this.psychologistInsights = document.getElementById('psychologistInsights');
        this.recommendationsList = document.getElementById('recommendationsList');
        this.assessmentHistoryContent = document.getElementById('assessmentHistoryContent');
        
        // Welcome elements
        this.welcomeTitle = document.getElementById('welcomeTitle');
        this.welcomeSubtitle = document.getElementById('welcomeSubtitle');
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser || this.currentUser.role !== 'student') {
            window.location.href = 'login.html';
            return;
        }

        // Update welcome message
        if (this.currentUser.firstName) {
            this.welcomeTitle.textContent = `${this.currentUser.firstName}'s Progress Dashboard`;
        }
    }

    async loadProgressData() {
        try {
            console.log('Loading enhanced progress data for user:', this.currentUser.id);
            
            const response = await fetch(`http://localhost:5000/api/assessments/student/progress`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                }
            });

            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('API Error Response:', errorText);
                throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
            }

            const data = await response.json();
            console.log('Fetched enhanced progress data:', data);
            
            if (data.success) {
                this.progressData = data;
                this.analytics = data.analytics;
                console.log('Analytics data:', this.analytics);
                this.updateDashboard();
            } else {
                console.error('API returned success: false', data);
                throw new Error('Failed to fetch progress data');
            }
            
        } catch (error) {
            console.error('Error loading progress data:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack
            });
            this.showErrorState();
        }
    }

    updateDashboard() {
        console.log('Updating dashboard with analytics:', this.analytics);
        this.updateAnalyticsOverview();
        this.updateStatusCard();
        this.createProgressChart();
        this.updateRiskDistribution();
        this.updatePsychologistInsights();
        this.updateRecommendations();
        this.updateAssessmentHistory();
    }

    updateAnalyticsOverview() {
        if (!this.analytics) return;

        // Current Score
        this.currentScoreElement.textContent = this.analytics.overallScore || 0;
        
        // Improvement Rate
        const improvementRate = this.analytics.improvementRate || 0;
        this.improvementRateElement.textContent = improvementRate > 0 ? `+${improvementRate}%` : `${improvementRate}%`;
        
        // Total Assessments
        this.totalAssessmentsElement.textContent = this.analytics.totalAssessments || 0;
        
        // Reviewed Assessments
        this.reviewedAssessmentsElement.textContent = this.analytics.reviewedAssessments || 0;
    }

    updateStatusCard() {
        if (!this.analytics) return;

        // Current Score Display
        this.currentScoreDisplay.textContent = this.analytics.overallScore || 0;
        
        // Risk Badge
        this.updateRiskBadge(this.analytics.riskLevel || 'low');
        
        // Trend Indicator
        this.updateTrendIndicator(this.analytics.trend || 'stable');
    }

    updateRiskBadge(riskLevel) {
        this.riskBadge.textContent = riskLevel.toUpperCase();
        this.riskBadge.className = 'risk-badge';
        this.riskBadge.classList.add(riskLevel);
    }

    updateTrendIndicator(trend) {
        const icon = this.trendIndicator.querySelector('i');
        const text = this.trendIndicator.querySelector('span');
        
        // Remove existing classes
        this.trendIndicator.className = 'trend-indicator';
        this.trendIndicator.classList.add(trend);
        
        // Update icon and text
        switch (trend) {
            case 'improving':
                icon.className = 'fas fa-arrow-up';
                text.textContent = 'Improving';
                break;
            case 'declining':
                icon.className = 'fas fa-arrow-down';
                text.textContent = 'Declining';
                break;
            default:
                icon.className = 'fas fa-minus';
                text.textContent = 'Stable';
        }
    }

    createProgressChart() {
        const ctx = document.getElementById('progressChartCanvas').getContext('2d');
        
        if (!this.analytics || !this.analytics.scoreHistory || this.analytics.scoreHistory.length === 0) {
            this.showEmptyChart(ctx, 'No assessment data available');
            return;
        }

        const labels = this.analytics.scoreHistory.map(item => 
            new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        );
        const scores = this.analytics.scoreHistory.map(item => item.score);

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Mental Health Score',
                    data: scores,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                elements: {
                    point: {
                        hoverBackgroundColor: '#1e40af'
                    }
                }
            }
        });
    }

    showEmptyChart(ctx, message) {
        ctx.font = '16px Poppins';
        ctx.fillStyle = '#6b7280';
        ctx.textAlign = 'center';
        ctx.fillText(message, ctx.canvas.width / 2, ctx.canvas.height / 2);
    }

    updateRiskDistribution() {
        if (!this.analytics || !this.analytics.riskDistribution) {
            this.riskBars.innerHTML = '<div class="empty-state"><i class="fas fa-shield-alt"></i><h3>No Risk Data</h3><p>Complete assessments to see risk distribution.</p></div>';
            return;
        }

        const { riskDistribution } = this.analytics;
        const total = Object.values(riskDistribution).reduce((sum, count) => sum + count, 0);
        
        if (total === 0) {
            this.riskBars.innerHTML = '<div class="empty-state"><i class="fas fa-shield-alt"></i><h3>No Risk Data</h3><p>Complete assessments to see risk distribution.</p></div>';
            return;
        }

        const riskLevels = ['low', 'moderate', 'high', 'critical', 'pending'];
        let riskBarsHTML = '';

        riskLevels.forEach(level => {
            const count = riskDistribution[level] || 0;
            const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
            
            riskBarsHTML += `
                <div class="risk-bar">
                    <div class="risk-bar-label">${level}</div>
                    <div class="risk-bar-fill">
                        <div class="risk-bar-progress ${level}" style="width: ${percentage}%"></div>
                    </div>
                    <div class="risk-bar-count">${count}</div>
                </div>
            `;
        });

        this.riskBars.innerHTML = riskBarsHTML;
    }

    updatePsychologistInsights() {
        if (!this.analytics || !this.analytics.psychologistInsights || this.analytics.psychologistInsights.length === 0) {
            this.psychologistInsights.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-lightbulb"></i>
                    <h3>No Insights Yet</h3>
                    <p>Your psychologist hasn't provided insights yet. Complete assessments and wait for reviews.</p>
                </div>
            `;
            return;
        }

        let insightsHTML = '';
        this.analytics.psychologistInsights.forEach(insight => {
            const date = new Date(insight.reviewedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            
            insightsHTML += `
                <div class="insight-item">
                    <div class="insight-title">${insight.assessmentTitle}</div>
                    <div class="insight-notes">${insight.notes}</div>
                    <div class="insight-meta">
                        Reviewed on ${date} • Risk Level: ${insight.riskLevel.toUpperCase()}
                        ${insight.actionRequired ? ` • Action Required: ${insight.actionRequired}` : ''}
                    </div>
                </div>
            `;
        });

        this.psychologistInsights.innerHTML = insightsHTML;
    }

    updateRecommendations() {
        if (!this.analytics || !this.analytics.recommendations || this.analytics.recommendations.length === 0) {
            this.recommendationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-star"></i>
                    <h3>No Recommendations</h3>
                    <p>Complete more assessments to get personalized recommendations.</p>
                </div>
            `;
            return;
        }

        let recommendationsHTML = '';
        this.analytics.recommendations.forEach(rec => {
            const iconClass = this.getRecommendationIcon(rec.type);
            
            recommendationsHTML += `
                <div class="recommendation-item ${rec.priority}">
                    <div class="recommendation-icon ${rec.priority}">
                        <i class="${iconClass}"></i>
                    </div>
                    <div class="recommendation-content">
                        <h4>${rec.title}</h4>
                        <p>${rec.message}</p>
                    </div>
                </div>
            `;
        });

        this.recommendationsList.innerHTML = recommendationsHTML;
    }

    getRecommendationIcon(type) {
        switch (type) {
            case 'urgent':
                return 'fas fa-exclamation-triangle';
            case 'warning':
                return 'fas fa-exclamation-circle';
            case 'action':
                return 'fas fa-tasks';
            case 'positive':
                return 'fas fa-thumbs-up';
            case 'info':
                return 'fas fa-info-circle';
            default:
                return 'fas fa-star';
        }
    }

    updateAssessmentHistory() {
        // Update statistics
        this.updateHistoryStats();
        
        if (!this.progressData || !this.progressData.assessments || this.progressData.assessments.length === 0) {
            this.showEmptyState();
            return;
        }

        // Get filter and sort preferences
        const statusFilter = document.getElementById('statusFilter')?.value || 'all';
        const sortBy = document.getElementById('sortBy')?.value || 'date';
        
        // Filter assessments
        let filteredAssessments = [...this.progressData.assessments];
        
        if (statusFilter === 'reviewed') {
            filteredAssessments = filteredAssessments.filter(a => a.review);
        } else if (statusFilter === 'pending') {
            filteredAssessments = filteredAssessments.filter(a => !a.review);
        }
        
        // Sort assessments
        filteredAssessments.sort((a, b) => {
            switch (sortBy) {
                case 'date':
                    return new Date(b.completedAt) - new Date(a.completedAt);
                case 'date-oldest':
                    return new Date(a.completedAt) - new Date(b.completedAt);
                case 'score':
                    return this.calculateAssessmentScore(b) - this.calculateAssessmentScore(a);
                case 'score-low':
                    return this.calculateAssessmentScore(a) - this.calculateAssessmentScore(b);
                case 'risk':
                    const riskOrder = { 'low': 1, 'moderate': 2, 'high': 3, 'critical': 4, 'pending': 0 };
                    const aRisk = a.riskLevel || 'low';
                    const bRisk = b.riskLevel || 'low';
                    return riskOrder[aRisk] - riskOrder[bRisk];
                default:
                    return new Date(b.completedAt) - new Date(a.completedAt);
            }
        });

        // Hide empty state if we have assessments
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = 'none';
        }

        let timelineHTML = '';
        filteredAssessments.forEach((assessment, index) => {
            const date = new Date(assessment.completedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            
            const score = this.calculateAssessmentScore(assessment);
            const hasReview = assessment.review ? 'Yes' : 'No';
            const riskLevel = assessment.riskLevel || 'pending';
            
            // Create timeline item
            timelineHTML += `
                <div class="timeline-item">
                    <div class="timeline-marker">
                        <div class="marker-dot ${hasReview === 'Yes' ? 'reviewed' : 'pending'}"></div>
                        ${index < filteredAssessments.length - 1 ? '<div class="timeline-line"></div>' : ''}
                    </div>
                    <div class="timeline-content">
                        <div class="assessment-card">
                            <div class="assessment-header">
                                <div class="assessment-title">
                                    <h4>${assessment.title || 'Assessment'}</h4>
                                    <div class="assessment-meta">
                                        <span class="meta-item">
                                            <i class="fas fa-calendar-alt"></i>
                                            ${date}
                                        </span>
                                        <span class="meta-item">
                                            <i class="fas fa-shield-alt"></i>
                                            ${riskLevel.toUpperCase()}
                                        </span>
                                        <span class="meta-item ${hasReview === 'Yes' ? 'reviewed' : 'pending'}">
                                            <i class="fas fa-user-md"></i>
                                            ${hasReview === 'Yes' ? 'Reviewed' : 'Pending'}
                                        </span>
                                    </div>
                                </div>
                                <div class="assessment-score">
                                    <div class="score-circle">
                                        <span class="score-value">${score}%</span>
                                    </div>
                                </div>
                            </div>
                            
                            ${this.createReviewSection(assessment)}
                        </div>
                    </div>
                </div>
            `;
        });

        this.assessmentHistoryContent.innerHTML = timelineHTML;
    }

    createReviewSection(assessment) {
        if (!assessment.review) {
            return `
                <div class="review-status pending">
                    <i class="fas fa-clock"></i>
                    <span>Awaiting psychologist review</span>
                </div>
            `;
        }

        const reviewDate = new Date(assessment.review.reviewedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });

        return `
            <div class="review-section">
                <div class="review-toggle" onclick="toggleReview(${assessment.id})">
                    <div class="review-header">
                        <h5><i class="fas fa-user-md"></i> Psychologist Review</h5>
                        <div class="review-header-right">
                            <span class="review-date">Reviewed on ${reviewDate}</span>
                            <i class="fas fa-chevron-down review-arrow" id="arrow-${assessment.id}"></i>
                        </div>
                    </div>
                </div>
                <div class="review-content" id="review-${assessment.id}" style="display: none;">
                    <div class="review-details">
                        <div class="review-risk">
                            <span class="risk-label">Risk Assessment:</span>
                            <span class="risk-value risk-${assessment.review.overallRiskLevel}">${assessment.review.overallRiskLevel.toUpperCase()}</span>
                        </div>
                        ${assessment.review.clinicalNotes ? `
                            <div class="review-notes">
                                <span class="notes-label">Clinical Notes:</span>
                                <p class="notes-content">${assessment.review.clinicalNotes}</p>
                            </div>
                        ` : ''}
                        ${assessment.review.actionRequired && assessment.review.actionRequired !== 'none' ? `
                            <div class="review-action">
                                <span class="action-label">Action Required:</span>
                                <span class="action-value">${this.formatActionRequired(assessment.review.actionRequired)}</span>
                            </div>
                        ` : ''}
                        ${assessment.review.actionNotes ? `
                            <div class="review-action-notes">
                                <span class="action-notes-label">Action Notes:</span>
                                <p class="action-notes-content">${assessment.review.actionNotes}</p>
                            </div>
                        ` : ''}
                        ${assessment.review.followUpDate ? `
                            <div class="review-followup">
                                <span class="followup-label">Follow-up Date:</span>
                                <span class="followup-value">${new Date(assessment.review.followUpDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                })}</span>
                            </div>
                        ` : ''}
                        ${assessment.review.isUrgent ? `
                            <div class="review-urgent">
                                <i class="fas fa-exclamation-triangle"></i>
                                <span>Urgent Review</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    updateHistoryStats() {
        if (!this.progressData || !this.progressData.assessments) return;
        
        const totalAssessments = this.progressData.assessments.length;
        const completedAssessments = this.progressData.assessments.filter(a => a.status === 'completed').length;
        const reviewedAssessments = this.progressData.assessments.filter(a => a.review).length;
        
        const totalElement = document.getElementById('totalAssessments');
        const completedElement = document.getElementById('completedAssessments');
        const reviewedElement = document.getElementById('reviewedAssessments');
        
        if (totalElement) totalElement.textContent = totalAssessments;
        if (completedElement) completedElement.textContent = completedAssessments;
        if (reviewedElement) reviewedElement.textContent = reviewedAssessments;
    }

    showEmptyState() {
        this.assessmentHistoryContent.innerHTML = '';
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = 'block';
        }
    }

    formatActionRequired(action) {
        const actionMap = {
            'emergency_contact': 'Emergency Contact Required',
            'immediate_intervention': 'Immediate Intervention',
            'follow_up_session': 'Follow-up Session',
            'medication_review': 'Medication Review',
            'counseling_referral': 'Counseling Referral',
            'none': 'No Action Required'
        };
        return actionMap[action] || action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    calculateAssessmentScore(assessment) {
        if (!assessment.answers || assessment.answers.length === 0) {
            return 0;
        }

        let totalScore = 0;
        let maxScore = 0;

        assessment.answers.forEach(answer => {
            const question = answer.question;
            if (question && question.type === 'scale') {
                const scaleValue = answer.scaleValue || parseInt(answer.answerValue) || 0;
                const scaleMax = question.scaleMax || 5;
                const scaleMin = question.scaleMin || 1;
                
                // Convert to 0-100 scale
                const normalizedScore = ((scaleValue - scaleMin) / (scaleMax - scaleMin)) * 100;
                totalScore += normalizedScore;
                maxScore += 100;
        } else {
                // For non-scale questions, use a default score
                totalScore += 50; // Neutral score
                maxScore += 100;
            }
        });

        return maxScore > 0 ? Math.round(totalScore / maxScore) : 0;
    }

    showErrorState() {
        this.assessmentHistoryContent.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Data</h3>
                <p>There was an error loading your progress data. Please try refreshing the page.</p>
            </div>
        `;
        
        this.psychologistInsights.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Insights</h3>
                <p>There was an error loading psychologist insights.</p>
            </div>
        `;
        
        this.recommendationsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Recommendations</h3>
                <p>There was an error loading recommendations.</p>
            </div>
        `;
    }
}

// Global function to toggle review visibility
function toggleReview(assessmentId) {
    const reviewContent = document.getElementById(`review-${assessmentId}`);
    const arrow = document.getElementById(`arrow-${assessmentId}`);
    
    if (reviewContent.style.display === 'none') {
        reviewContent.style.display = 'block';
        arrow.classList.remove('fa-chevron-down');
        arrow.classList.add('fa-chevron-up');
    } else {
        reviewContent.style.display = 'none';
        arrow.classList.remove('fa-chevron-up');
        arrow.classList.add('fa-chevron-down');
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const progressTracker = new EnhancedProgressTracker();
    
    // Add event listeners for filters
    const statusFilter = document.getElementById('statusFilter');
    const sortBy = document.getElementById('sortBy');
    
    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            progressTracker.updateAssessmentHistory();
        });
    }
    
    if (sortBy) {
        sortBy.addEventListener('change', () => {
            progressTracker.updateAssessmentHistory();
        });
    }
});