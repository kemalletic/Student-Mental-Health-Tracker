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
        // Header elements
        this.welcomeTitle = document.getElementById('welcomeTitle');
        this.welcomeSubtitle = document.getElementById('welcomeSubtitle');
        
        // Status card elements
        this.currentScore = document.getElementById('currentScore');
        this.statusBadge = document.getElementById('statusBadge');
        this.trendIndicator = document.getElementById('trendIndicator');
        
        // Content areas
        this.professorInsights = document.getElementById('professorInsights');
        this.riskDistribution = document.getElementById('riskDistribution');
        this.recommendationsList = document.getElementById('recommendationsList');
        this.assessmentHistory = document.getElementById('assessmentHistory');
        
        // Chart element
        this.chartCanvas = document.getElementById('progressChart');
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
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                }
            });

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
                this.updateDashboard();
            } else {
                console.error('API returned success: false', data);
                throw new Error('Failed to fetch progress data');
            }
            
        } catch (error) {
            console.error('Error loading progress data:', error);
            this.showErrorState();
        }
    }

    updateDashboard() {
        console.log('Updating dashboard with analytics:', this.analytics);
        console.log('Progress data:', this.progressData);
        this.updateCurrentStatus();
        this.updateProfessorInsights();
        this.createProgressChart();
        this.updateRiskDistribution();
        this.updateRecommendations();
        this.updateAssessmentHistory();
    }

    updateCurrentStatus() {
        const { overallScore, riskLevel, trend } = this.analytics;
        
        
        // Update current score (now calculated as last 3 assessments average)
        this.currentScore.textContent = overallScore || 0;
        
        // Update status badge with more descriptive text
        this.statusBadge.textContent = this.getRiskLevelText(riskLevel);
        this.statusBadge.className = `status-badge ${riskLevel}`;
        
        // Update trend indicator with more context
        const trendIcon = this.getTrendIcon(trend);
        const trendText = this.getTrendText(trend);
        this.trendIndicator.innerHTML = `${trendIcon} <span>${trendText}</span>`;
        this.trendIndicator.className = `trend-indicator ${trend}`;
        
        // Add helpful context based on score
        this.updateStatusContext(overallScore, riskLevel);
    }
    
    updateStatusContext(score, riskLevel) {
        const statusLabel = document.querySelector('.status-label');
        if (statusLabel) {
            let contextText = '';
            if (score >= 80) {
                contextText = 'Excellent mental health - Keep up the great work!';
            } else if (score >= 60) {
                contextText = 'Good mental health - Continue monitoring your well-being';
            } else if (score >= 40) {
                contextText = 'Some concerns detected - Consider reaching out for support';
            } else {
                contextText = 'Significant concerns - Please seek professional help';
            }
            statusLabel.textContent = `Overall Mental Health Score (Last 3 Assessments Average) - ${contextText}`;
        }
    }

    updateProfessorInsights() {
        const insights = this.getProfessorInsights();
        
        if (insights.length === 0) {
            this.professorInsights.innerHTML = `
                <div class="no-feedback">
                    <i class="fas fa-user-md"></i>
                    <h3>No Professor Feedback Yet</h3>
                    <p>Your professor will provide personalized insights and recommendations after reviewing your assessments. Check back after your next assessment review!</p>
                </div>
            `;
            return;
        }

        this.professorInsights.innerHTML = insights.map((insight, index) => `
            <div class="insight-item" data-insight-index="${index}">
                <div class="insight-header">
                    <div class="insight-title">
                        <h4>Assessment Review - ${insight.assessmentTitle || 'Recent Assessment'}</h4>
                        <span class="risk-level-display ${insight.overallRiskLevel}">
                            <i class="fas fa-shield-alt"></i>
                            ${this.getRiskLevelText(insight.overallRiskLevel)}
                        </span>
                    </div>
                    <div class="insight-meta">
                        <span class="insight-date">${this.formatDate(insight.reviewedAt)}</span>
                        <button class="expand-btn" onclick="progressTracker.toggleInsight(${index})" title="Click to view detailed assessment review">
                            <i class="fas fa-chevron-down"></i>
                            <span class="expand-text">View Details</span>
                        </button>
                    </div>
                </div>
                <div class="insight-content">
                    ${insight.clinicalNotes ? insight.clinicalNotes : 'No specific clinical notes provided, but your assessment has been reviewed by your professor.'}
                </div>
                ${insight.actionRequired !== 'none' ? `
                    <div class="insight-actions">
                        <span class="action-tag ${insight.isUrgent ? 'urgent' : ''} ${insight.actionCompleted ? 'completed' : ''}">
                            <i class="fas fa-${this.getActionIcon(insight.actionRequired)}"></i>
                            ${this.getActionText(insight.actionRequired)}
                        </span>
                        ${insight.actionDeadline ? `
                            <span class="action-tag ${this.getActionDeadlineClass(insight.actionDeadline, insight.actionCompleted)}">
                                <i class="fas fa-calendar"></i>
                                ${this.getActionDeadlineText(insight.actionDeadline, insight.actionCompleted)}
                            </span>
                        ` : ''}
                    </div>
                ` : ''}
                
                <!-- Detailed Review Section -->
                <div class="detailed-review" id="detailed-review-${index}">
                    ${this.renderDetailedReview(insight)}
                </div>
            </div>
        `).join('');
    }

    getProfessorInsights() {
        if (!this.progressData || !this.progressData.assessments) return [];
        
        return this.progressData.assessments
            .filter(assessment => assessment.review)
            .map(assessment => ({
                ...assessment.review,
                assessmentTitle: assessment.title,
                completedAt: assessment.completedAt,
                assessment: assessment, // Include full assessment data for detailed view
                psychologist: assessment.psychologist
            }))
            .sort((a, b) => new Date(b.reviewedAt) - new Date(a.reviewedAt))
            .slice(0, 5); // Show only the 5 most recent insights
    }

    toggleInsight(index) {
        const insightItem = document.querySelector(`[data-insight-index="${index}"]`);
        const detailedReview = document.getElementById(`detailed-review-${index}`);
        const expandBtn = insightItem.querySelector('.expand-btn');
        const expandIcon = expandBtn.querySelector('i');
        const expandText = expandBtn.querySelector('.expand-text');
        
        if (detailedReview.classList.contains('expanded')) {
            detailedReview.classList.remove('expanded');
            insightItem.classList.remove('expanded');
            expandIcon.className = 'fas fa-chevron-down';
            expandText.textContent = 'View Details';
        } else {
            detailedReview.classList.add('expanded');
            insightItem.classList.add('expanded');
            expandIcon.className = 'fas fa-chevron-up';
            expandText.textContent = 'Hide Details';
        }
    }

    renderDetailedReview(insight) {
        const assessment = insight.assessment;
        const psychologist = insight.psychologist;
        
        return `
            <!-- Professor Information -->
            <div class="review-section">
                <h5><i class="fas fa-user-md"></i>Reviewed by Professor</h5>
                <div class="professor-info">
                    <div class="professor-avatar">
                        ${psychologist ? (psychologist.firstName?.[0] || 'P') + (psychologist.lastName?.[0] || '') : 'P'}
                    </div>
                    <div class="professor-details">
                        <h6>${psychologist ? `${psychologist.firstName} ${psychologist.lastName}` : 'Professor'}</h6>
                        <p>Reviewed on ${this.formatDate(insight.reviewedAt)}</p>
                    </div>
                </div>
            </div>

            <!-- Risk Assessment -->
            <div class="review-section">
                <h5><i class="fas fa-shield-alt"></i>Risk Assessment</h5>
                <div class="risk-level-display ${insight.overallRiskLevel}">
                    <i class="fas fa-shield-alt"></i>
                    ${this.getRiskLevelText(insight.overallRiskLevel)}
                </div>
                <p style="margin-top: 0.5rem; color: #6b7280; font-size: 0.9rem;">
                    ${this.getRiskLevelDescription(insight.overallRiskLevel)}
                </p>
            </div>

            <!-- Clinical Notes -->
            ${insight.clinicalNotes ? `
                <div class="review-section">
                    <h5><i class="fas fa-stethoscope"></i>Clinical Notes</h5>
                    <div class="clinical-notes">
                        ${insight.clinicalNotes}
                    </div>
                </div>
            ` : ''}

            <!-- Action Items -->
            ${insight.actionRequired !== 'none' ? `
                <div class="review-section">
                    <h5><i class="fas fa-tasks"></i>Action Items</h5>
                    <div class="action-details ${insight.isUrgent ? 'urgent' : ''} ${insight.actionCompleted ? 'completed' : ''}">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <i class="fas fa-${this.getActionIcon(insight.actionRequired)}"></i>
                            <strong>${this.getActionText(insight.actionRequired)}</strong>
                            ${insight.isUrgent ? '<span style="color: #dc2626; font-size: 0.8rem;">URGENT</span>' : ''}
                        </div>
                        ${insight.actionNotes ? `<p style="margin: 0.5rem 0;">${insight.actionNotes}</p>` : ''}
                        ${insight.actionDeadline ? `
                            <div class="action-deadline ${this.getActionDeadlineClass(insight.actionDeadline, insight.actionCompleted)}">
                                <i class="fas fa-calendar"></i>
                                ${this.getActionDeadlineText(insight.actionDeadline, insight.actionCompleted)}
                            </div>
                        ` : ''}
                        ${insight.followUpDate ? `
                            <div style="margin-top: 0.5rem; font-size: 0.9rem; color: #6b7280;">
                                <i class="fas fa-calendar-check"></i>
                                Follow-up scheduled: ${this.formatDate(insight.followUpDate)}
                            </div>
                        ` : ''}
                    </div>
                </div>
            ` : ''}

            <!-- Assessment Answers Review -->
            ${assessment && assessment.answers ? `
                <div class="review-section">
                    <h5><i class="fas fa-clipboard-list"></i>Assessment Questions & Responses</h5>
                    <div class="questions-summary">
                        <i class="fas fa-info-circle"></i>
                        <span>This assessment contains ${assessment.answers.length} question${assessment.answers.length !== 1 ? 's' : ''}. Click to view detailed responses.</span>
                    </div>
                    <div class="assessment-answers">
                        ${this.renderDetailedAssessmentAnswers(assessment.answers)}
                    </div>
                </div>
            ` : ''}
        `;
    }

    renderAssessmentAnswers(answers) {
        if (!answers || answers.length === 0) {
            return '<p style="color: #6b7280; font-style: italic;">No detailed answers available for this assessment.</p>';
        }

        return answers.map(answer => {
            const question = answer.question;
            const isFlagged = answer.isFlagged;
            
            return `
                <div class="answer-item">
                    <div class="answer-question">
                        <h6>${question.questionText}</h6>
                        <p>Question Type: ${question.type}</p>
                        ${isFlagged ? `
                            <div class="answer-flagged">
                                <i class="fas fa-flag"></i>
                                Flagged for review: ${answer.flagReason || 'No reason provided'}
                            </div>
                        ` : ''}
                    </div>
                    <div class="answer-response">
                        <div class="answer-value">
                            ${this.formatAnswerValue(answer, question)}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderDetailedAssessmentAnswers(answers) {
        if (!answers || answers.length === 0) {
            return '<p style="color: #6b7280; font-style: italic;">No detailed answers available for this assessment.</p>';
        }

        return answers.map((answer, index) => {
            const question = answer.question;
            const isFlagged = answer.isFlagged;
            
            return `
                <div class="detailed-answer-item">
                    <div class="question-header">
                        <div class="question-number">Q${index + 1}</div>
                        <div class="question-type-badge ${question.type}">
                            <i class="fas fa-${this.getQuestionTypeIcon(question.type)}"></i>
                            ${this.getQuestionTypeLabel(question.type)}
                        </div>
                    </div>
                    
                    <div class="question-content">
                        <h6 class="question-text">${question.questionText}</h6>
                        ${question.scaleMin && question.scaleMax ? `
                            <div class="scale-info">
                                <span class="scale-range">Scale: ${question.scaleMin} - ${question.scaleMax}</span>
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="answer-content">
                        <div class="answer-label">Your Response:</div>
                        <div class="answer-value-detailed">
                            ${this.formatDetailedAnswerValue(answer, question)}
                        </div>
                        ${isFlagged ? `
                            <div class="answer-flagged-detailed">
                                <i class="fas fa-flag"></i>
                                <span>Flagged for review: ${answer.flagReason || 'No reason provided'}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    formatAnswerValue(answer, question) {
        if (question.type === 'scale') {
            const scaleValue = answer.scaleValue || answer.answerValue;
            const maxValue = question.scaleMax || 5;
            const minValue = question.scaleMin || 1;
            return `${scaleValue}/${maxValue}`;
        } else if (question.type === 'text') {
            const textResponse = answer.textResponse || answer.answerValue;
            return textResponse.length > 50 ? 
                textResponse.substring(0, 50) + '...' : 
                textResponse;
        } else {
            return answer.answerValue || 'No response';
        }
    }

    formatDetailedAnswerValue(answer, question) {
        if (question.type === 'scale') {
            const scaleValue = answer.scaleValue || answer.answerValue;
            const maxValue = question.scaleMax || 5;
            const minValue = question.scaleMin || 1;
            const percentage = ((scaleValue - minValue) / (maxValue - minValue)) * 100;
            
            return `
                <div class="scale-response">
                    <div class="scale-value">${scaleValue} out of ${maxValue}</div>
                    <div class="scale-bar">
                        <div class="scale-fill" style="width: ${percentage}%"></div>
                    </div>
                    <div class="scale-labels">
                        <span>${minValue}</span>
                        <span>${maxValue}</span>
                    </div>
                </div>
            `;
        } else if (question.type === 'text') {
            const textResponse = answer.textResponse || answer.answerValue;
            return `
                <div class="text-response">
                    <div class="text-content">${textResponse}</div>
                </div>
            `;
        } else if (question.type === 'multiple_choice') {
            return `
                <div class="choice-response">
                    <div class="selected-choice">${answer.answerValue}</div>
                </div>
            `;
        } else {
            return `
                <div class="generic-response">
                    <div class="response-value">${answer.answerValue || 'No response'}</div>
                </div>
            `;
        }
    }

    getQuestionTypeIcon(type) {
        const icons = {
            'scale': 'sliders-h',
            'text': 'align-left',
            'multiple_choice': 'list-ul',
            'yes_no': 'check-circle',
            'rating': 'star'
        };
        return icons[type] || 'question-circle';
    }

    getQuestionTypeLabel(type) {
        const labels = {
            'scale': 'Scale Question',
            'text': 'Text Response',
            'multiple_choice': 'Multiple Choice',
            'yes_no': 'Yes/No',
            'rating': 'Rating'
        };
        return labels[type] || 'Question';
    }

    getActionDeadlineClass(deadline, completed) {
        if (completed) return 'completed';
        
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const diffTime = deadlineDate - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return 'overdue';
        if (diffDays <= 3) return 'upcoming';
        return '';
    }

    getActionDeadlineText(deadline, completed) {
        if (completed) return 'Completed';
        
        const now = new Date();
        const deadlineDate = new Date(deadline);
        const diffTime = deadlineDate - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`;
        if (diffDays === 0) return 'Due today';
        if (diffDays === 1) return 'Due tomorrow';
        return `Due in ${diffDays} days`;
    }

    getRiskLevelDescription(riskLevel) {
        const descriptions = {
            'no_risk': 'Excellent mental health! Your assessment shows no areas of concern. Keep up the great work!',
            'low': 'Your assessment shows minimal concerns. Continue with your current wellness practices.',
            'moderate': 'Some areas of concern were identified. Consider implementing additional self-care strategies.',
            'high': 'Significant concerns were noted. It\'s important to address these areas with professional support.',
            'critical': 'Critical concerns require immediate attention. Please seek professional help as soon as possible.'
        };
        return descriptions[riskLevel] || 'Risk level assessment completed.';
    }

    createProgressChart() {
        const ctx = this.chartCanvas.getContext('2d');
        
        if (this.chart) {
            this.chart.destroy();
        }

        const chartData = this.getChartData();

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [{
                    label: 'Mental Health Score',
                    data: chartData.scores,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#667eea',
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
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            callback: function(value) {
                                return value + '%';
                            }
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
                        hoverBackgroundColor: '#667eea'
                    }
                }
            }
        });
    }

    getChartData() {
        if (!this.progressData || !this.progressData.assessments) {
            return { labels: [], scores: [] };
        }

        const assessments = this.progressData.assessments
            .filter(assessment => assessment.review)
            .sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));

        return {
            labels: assessments.map(assessment => 
                this.formatDate(assessment.completedAt, 'short')
            ),
            scores: assessments.map(assessment => 
                this.calculateAssessmentScore(assessment)
            )
        };
    }

    calculateAssessmentScore(assessment) {
        // Calculate score based on professor's risk assessment
        const riskLevel = assessment.review?.overallRiskLevel || assessment.riskLevel || 'low';
        
        // Convert risk level to a score (higher is better)
        const riskLevelScores = {
            'no_risk': 100,   // Excellent mental health
            'low': 85,        // Good mental health
            'moderate': 65,   // Some concerns
            'high': 40,       // Significant concerns
            'critical': 20    // Serious concerns
        };
        
        return riskLevelScores[riskLevel] || 50;
    }

    // Calculate overall score based on average of last 3 assessments
    calculateOverallScore(assessments) {
        if (assessments.length === 0) return 0;
        
        const lastThreeAssessments = assessments.slice(-3);
        const lastThreeScores = lastThreeAssessments.map(assessment => 
            this.calculateAssessmentScore(assessment)
        );
        
        return Math.round(
            lastThreeScores.reduce((sum, score) => sum + score, 0) / lastThreeScores.length
        );
    }

    updateRiskDistribution() {
        const distribution = this.analytics.riskDistribution || { no_risk: 0, low: 0, moderate: 0, high: 0, critical: 0, pending: 0 };
        
        // Define the order and labels for risk levels
        const riskLevels = [
            { key: 'no_risk', label: 'No Risk' },
            { key: 'low', label: 'Low Risk' },
            { key: 'moderate', label: 'Moderate Risk' },
            { key: 'high', label: 'High Risk' },
            { key: 'critical', label: 'Critical Risk' },
            { key: 'pending', label: 'Pending Review' }
        ];
        
        this.riskDistribution.innerHTML = riskLevels.map(({ key, label }) => `
            <div class="risk-item ${key}">
                <div class="risk-count">${distribution[key] || 0}</div>
                <div class="risk-label">${label}</div>
            </div>
        `).join('');
    }

    updateRecommendations() {
        const recommendations = this.generateRecommendations();
        
        if (recommendations.length === 0) {
            this.recommendationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-lightbulb"></i>
                    <h3>No Recommendations Yet</h3>
                    <p>Complete more assessments to receive personalized recommendations.</p>
                </div>
            `;
            return;
        }

        this.recommendationsList.innerHTML = recommendations.map(rec => `
            <div class="recommendation-item">
                <div class="recommendation-icon">
                    <i class="fas ${rec.icon}"></i>
                    </div>
                    <div class="recommendation-content">
                        <h4>${rec.title}</h4>
                    <p>${rec.description}</p>
                </div>
            </div>
        `).join('');
    }

    generateRecommendations() {
        const recommendations = [];
        const insights = this.getProfessorInsights();
        const { riskLevel, trend, overallScore } = this.analytics;

        // Based on current risk level and score
        if (riskLevel === 'critical' || overallScore < 30) {
            recommendations.push({
                icon: 'fa-phone',
                title: 'Seek Immediate Support',
                description: 'Your mental health assessment indicates critical concerns. Please contact your professor or mental health services immediately for support.'
            });
        } else if (riskLevel === 'high' || overallScore < 50) {
            recommendations.push({
                icon: 'fa-user-md',
                title: 'Schedule Professional Meeting',
                description: 'Your professor has identified significant concerns. Schedule a meeting to discuss your mental health and develop a support plan.'
            });
        }

        // Based on trend
        if (trend === 'declining') {
            recommendations.push({
                icon: 'fa-chart-line',
                title: 'Focus on Improvement Areas',
                description: 'Your recent assessments show a declining trend. Work with your professor to identify specific strategies for improvement.'
            });
        } else if (trend === 'improving') {
            recommendations.push({
                icon: 'fa-thumbs-up',
                title: 'Continue Your Progress',
                description: 'You\'re making excellent progress! Keep up with your current strategies and maintain regular check-ins with your professor.'
            });
        }

        // Based on professor feedback
        const urgentActions = insights.filter(insight => insight.isUrgent);
        if (urgentActions.length > 0) {
            recommendations.push({
                icon: 'fa-exclamation-triangle',
                title: 'Address Urgent Actions',
                description: 'Your professor has marked some actions as urgent. Please review and address them promptly to ensure your well-being.'
            });
        }

        // Based on assessment frequency
        const totalAssessments = this.analytics.totalAssessments || 0;
        if (totalAssessments < 3) {
            recommendations.push({
                icon: 'fa-clipboard-check',
                title: 'Complete More Assessments',
                description: 'Complete more assessments to get a better understanding of your mental health patterns and receive more personalized recommendations.'
            });
        }

        // General wellness recommendations
        if (recommendations.length === 0) {
            recommendations.push({
                icon: 'fa-heart',
                title: 'Maintain Mental Wellness',
                description: 'Continue practicing good mental health habits like regular exercise, adequate sleep, and staying connected with supportive people.'
            });
        }

        return recommendations.slice(0, 4); // Show max 4 recommendations
    }

    updateAssessmentHistory() {
        if (!this.progressData || !this.progressData.assessments) {
            this.assessmentHistory.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No Assessments Yet</h3>
                    <p>Complete your first assessment to start tracking your progress.</p>
                </div>
            `;
            return;
        }

        const assessments = this.progressData.assessments
            .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
            .slice(0, 5); // Show only the 5 most recent

        this.assessmentHistory.innerHTML = assessments.map(assessment => `
            <div class="history-item">
                <div class="history-info">
                    <h4>${assessment.title}</h4>
                    <div class="history-meta">
                        <span>Completed: ${this.formatDate(assessment.completedAt)}</span>
                        <span>Score: ${this.calculateAssessmentScore(assessment)}%</span>
                    </div>
                </div>
                <div class="history-status">
                    <div class="status-dot ${this.getStatusClass(assessment)}"></div>
                    <span>${this.getStatusText(assessment)}</span>
                </div>
            </div>
        `).join('');
    }

    getStatusClass(assessment) {
        if (assessment.review?.isUrgent) return 'urgent';
        if (assessment.review) return 'reviewed';
        return 'pending';
    }

    getStatusText(assessment) {
        if (assessment.review?.isUrgent) return 'Urgent Review';
        if (assessment.review) return 'Reviewed';
        return 'Pending Review';
    }

    // Helper methods
    getRiskLevelText(riskLevel) {
        const texts = {
            'no_risk': 'No Risk',
            'low': 'Low Risk',
            'moderate': 'Moderate Risk',
            'high': 'High Risk',
            'critical': 'Critical Risk'
        };
        return texts[riskLevel] || 'Unknown';
    }

    getTrendIcon(trend) {
        const icons = {
            'improving': '<i class="fas fa-arrow-up"></i>',
            'stable': '<i class="fas fa-minus"></i>',
            'declining': '<i class="fas fa-arrow-down"></i>'
        };
        return icons[trend] || '<i class="fas fa-minus"></i>';
    }

    getTrendText(trend) {
        const texts = {
            'improving': 'Improving',
            'stable': 'Stable',
            'declining': 'Needs Attention'
        };
        return texts[trend] || 'Stable';
    }

    getActionText(action) {
        const texts = {
            'none': 'No Action Required',
            'schedule_meeting': 'Schedule Meeting',
            'immediate_call': 'Immediate Call',
            'emergency_contact': 'Emergency Contact',
            'referral': 'Referral Required'
        };
        return texts[action] || action;
    }
    
    getActionIcon(action) {
        const icons = {
            'none': 'check',
            'schedule_meeting': 'calendar-plus',
            'immediate_call': 'phone',
            'emergency_contact': 'exclamation-triangle',
            'referral': 'user-md'
        };
        return icons[action] || 'info-circle';
    }

    formatDate(dateString, format = 'long') {
        const date = new Date(dateString);
        if (format === 'short') {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
    }

    showErrorState() {
        // Show error state for all sections
        this.professorInsights.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Data</h3>
                <p>There was an error loading your progress data. Please try again later.</p>
            </div>
        `;
        
        this.riskDistribution.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Data</h3>
            </div>
        `;
        
        this.recommendationsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Data</h3>
            </div>
        `;
        
        this.assessmentHistory.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Unable to Load Data</h3>
            </div>
        `;
    }
}

// Initialize the progress tracker when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.progressTracker = new EnhancedProgressTracker();
    
    // Add event listeners for filters
    const statusFilter = document.getElementById('statusFilter');
    const sortBy = document.getElementById('sortBy');
    
    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            window.progressTracker.updateAssessmentHistory();
        });
    }
    
    if (sortBy) {
        sortBy.addEventListener('change', () => {
            window.progressTracker.updateAssessmentHistory();
        });
    }
});