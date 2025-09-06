class AssessmentReviewManager {
    constructor() {
        this.currentUser = null;
        this.assessmentId = null;
        this.assessment = null;
        this.review = null;
        
        this.initializeElements();
        this.checkAuth();
    }

    initializeElements() {
        // Form elements
        this.riskLevelOptions = document.querySelectorAll('.risk-option');
        this.actionOptions = document.querySelectorAll('.action-option');
        this.isUrgentCheckbox = document.getElementById('isUrgent');
        this.clinicalNotes = document.getElementById('clinicalNotes');
        this.actionDeadline = document.getElementById('actionDeadline');
        this.followUpDate = document.getElementById('followUpDate');
        this.actionNotes = document.getElementById('actionNotes');
        
        // Display elements
        this.loadingMessage = document.getElementById('loadingMessage');
        this.reviewContent = document.getElementById('reviewContent');
        this.assessmentTitle = document.getElementById('assessmentTitle');
        this.riskBadge = document.getElementById('riskBadge');
        this.studentName = document.getElementById('studentName');
        this.completedDate = document.getElementById('completedDate');
        this.questionCount = document.getElementById('questionCount');
        this.dueDate = document.getElementById('dueDate');
        this.answersContainer = document.getElementById('answersContainer');
        
        // Setup real-time validation
        this.setupRealTimeValidation();
        
        // Initialize submit button state
        this.updateSubmitButtonState(false);
    }

    checkAuth() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
        
        if (!this.currentUser.id || this.currentUser.role !== 'psychologist') {
            alert('Access denied. Psychologist login required.');
            window.location.href = 'login.html';
            return;
        }

        this.loadAssessment();
    }

    async loadAssessment() {
        try {
            // Get assessment ID from URL parameters
            const urlParams = new URLSearchParams(window.location.search);
            this.assessmentId = urlParams.get('id');

            if (!this.assessmentId) {
                this.showError('Assessment ID not provided');
                return;
            }

            // Load assessment data (includes review if it exists)
            await this.fetchAssessment();
            
            // Display the assessment
            this.displayAssessment();
            
            // Hide loading and show content
            this.loadingMessage.style.display = 'none';
            this.reviewContent.style.display = 'block';

        } catch (error) {
            console.error('Error loading assessment:', error);
            this.showError('Failed to load assessment');
        }
    }

    async fetchAssessment() {
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/assessment-reviews/assessment/${this.assessmentId}`, {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch assessment: ${response.status}`);
        }

        const data = await response.json();
        this.assessment = data.assessment;
        
        // Set review data if it exists
        if (data.review) {
            this.review = data.review;
            this.populateReviewForm();
        }
    }


    displayAssessment() {
        if (!this.assessment) return;

        // Basic assessment info
        this.assessmentTitle.textContent = this.assessment.title || 'Assessment';
        this.studentName.textContent = this.assessment.student ? 
            `${this.assessment.student.firstName} ${this.assessment.student.lastName}` : 'Unknown Student';
        
        this.completedDate.textContent = this.assessment.completedAt ? 
            new Date(this.assessment.completedAt).toLocaleDateString() : 'Not completed';
        
        this.questionCount.textContent = this.assessment.questions ? this.assessment.questions.length : 0;
        
        this.dueDate.textContent = this.assessment.dueDate ? 
            new Date(this.assessment.dueDate).toLocaleDateString() : 'No due date';

        // Risk level and score
        const riskLevel = this.assessment.riskLevel || 'low';
        this.riskBadge.textContent = riskLevel.toUpperCase();
        this.riskBadge.className = `risk-badge risk-${riskLevel}`;
        

        // Display answers
        this.displayAnswers();
    }


    displayAnswers() {
        if (!this.assessment || !this.assessment.answers || this.assessment.answers.length === 0) {
            this.answersContainer.innerHTML = '<p>No answers available.</p>';
            return;
        }

        const answersHTML = this.assessment.answers.map((answer, index) => {
            const question = answer.question;
            let answerDisplay = '';

            if (question.type === 'scale') {
                const scaleValue = answer.scaleValue || parseInt(answer.answerValue) || 0;
                answerDisplay = `
                    <div class="scale-answer">
                        <div class="scale-value">${scaleValue}</div>
                        <div class="scale-label">${question.scaleMin || 1} - ${question.scaleMax || 5}</div>
                    </div>
                `;
            } else if (question.type === 'text') {
                answerDisplay = `<div class="text-answer">"${answer.answerValue || 'No answer'}"</div>`;
            } else if (question.type === 'multiple_choice') {
                answerDisplay = `<div class="text-answer">${answer.answerValue || 'No answer'}</div>`;
            }

            return `
                <div class="question-item">
                    <div class="question-header">
                        <div class="question-text">${question.questionText || 'Question'}</div>
                        <div class="question-type">${question.type}</div>
                    </div>
                    <div class="answer-display">
                        ${answerDisplay}
                    </div>
                </div>
            `;
        }).join('');

        this.answersContainer.innerHTML = answersHTML;
    }

    populateReviewForm() {
        if (!this.review) return;

        // Set risk level
        if (this.review.overallRiskLevel) {
            this.selectRiskLevel(null, this.review.overallRiskLevel);
        }

        // Set action required
        if (this.review.actionRequired) {
            this.selectAction(null, this.review.actionRequired);
        }

        // Set other fields
        this.isUrgentCheckbox.checked = this.review.isUrgent || false;
        this.clinicalNotes.value = this.review.clinicalNotes || '';
        this.actionNotes.value = this.review.actionNotes || '';
        
        if (this.review.actionDeadline) {
            this.actionDeadline.value = new Date(this.review.actionDeadline).toISOString().split('T')[0];
        }
        
        if (this.review.followUpDate) {
            this.followUpDate.value = new Date(this.review.followUpDate).toISOString().split('T')[0];
        }
    }

    selectRiskLevel(element, riskLevel) {
        // Remove selected class from all options
        this.riskLevelOptions.forEach(option => {
            option.classList.remove('selected');
        });

        // Add selected class to clicked option or find by data attribute
        if (element) {
            element.classList.add('selected');
        } else {
            const targetOption = document.querySelector(`[data-risk="${riskLevel}"]`);
            if (targetOption) {
                targetOption.classList.add('selected');
            }
        }
    }

    selectAction(element, action) {
        // Remove selected class from all options
        this.actionOptions.forEach(option => {
            option.classList.remove('selected');
        });

        // Add selected class to clicked option or find by data attribute
        if (element) {
            element.classList.add('selected');
        } else {
            const targetOption = document.querySelector(`[data-action="${action}"]`);
            if (targetOption) {
                targetOption.classList.add('selected');
            }
        }
    }

    getSelectedRiskLevel() {
        const selected = document.querySelector('.risk-option.selected');
        return selected ? selected.dataset.risk : null;
    }

    getSelectedAction() {
        const selected = document.querySelector('.action-option.selected');
        return selected ? selected.dataset.action : null;
    }

    validateReviewForm() {
        const errors = [];
        
        // Clear previous error highlighting
        this.clearValidationErrors();

        // Check if risk level is selected
        if (!this.getSelectedRiskLevel()) {
            errors.push('• Overall Risk Level is required');
            this.highlightError('risk-level-selector');
        }

        // Check if clinical notes are provided
        if (!this.clinicalNotes.value.trim()) {
            errors.push('• Clinical Notes are required');
            this.highlightError('clinicalNotes');
        }

        // Check if action required is selected
        if (!this.getSelectedAction()) {
            errors.push('• Action Required is required');
            this.highlightError('action-required-selector');
        }

        // If action is not "none", check for additional required fields
        const selectedAction = this.getSelectedAction();
        if (selectedAction && selectedAction !== 'none') {
            // Check if action notes are provided for non-none actions
            if (!this.actionNotes.value.trim()) {
                errors.push('• Action Notes are required when action is required');
                this.highlightError('actionNotes');
            }

            // Check if action deadline is provided for urgent actions
            if (selectedAction === 'immediate_call' || selectedAction === 'emergency_contact') {
                if (!this.actionDeadline.value) {
                    errors.push('• Action Deadline is required for urgent actions');
                    this.highlightError('actionDeadline');
                }
            }

            // Check if follow-up date is provided for certain actions
            if (selectedAction === 'schedule_meeting' || selectedAction === 'referral') {
                if (!this.followUpDate.value) {
                    errors.push('• Follow-up Date is required for this action type');
                    this.highlightError('followUpDate');
                }
            }
        }

        return errors;
    }

    highlightError(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.style.borderColor = '#dc2626';
            element.style.backgroundColor = '#fef2f2';
        }
    }

    clearValidationErrors() {
        const elements = [
            'risk-level-selector',
            'action-required-selector', 
            'clinicalNotes',
            'actionNotes',
            'actionDeadline',
            'followUpDate'
        ];
        
        elements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.style.borderColor = '';
                element.style.backgroundColor = '';
            }
        });
    }

    updateSubmitButtonState(isValid) {
        const submitButton = document.querySelector('button[onclick="submitReview()"]');
        if (submitButton) {
            if (isValid) {
                submitButton.disabled = false;
                submitButton.textContent = 'Submit Review';
                submitButton.style.opacity = '1';
                submitButton.style.cursor = 'pointer';
            } else {
                submitButton.disabled = true;
                submitButton.textContent = 'Complete Required Fields';
                submitButton.style.opacity = '0.6';
                submitButton.style.cursor = 'not-allowed';
            }
        }
    }

    setupRealTimeValidation() {
        // Add event listeners for real-time validation
        const elements = [
            'clinicalNotes',
            'actionNotes',
            'actionDeadline',
            'followUpDate'
        ];

        elements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('input', () => {
                    this.validateAndUpdateButton();
                });
            }
        });

        // Add click listeners for risk level and action selection
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('risk-option') || e.target.classList.contains('action-option')) {
                setTimeout(() => {
                    this.validateAndUpdateButton();
                }, 100);
            }
        });
    }

    validateAndUpdateButton() {
        const validationErrors = this.validateReviewForm();
        const isValid = validationErrors.length === 0;
        this.updateSubmitButtonState(isValid);
    }

    async saveReview() {
        try {
            // Validate required fields
            const validationErrors = this.validateReviewForm();
            if (validationErrors.length > 0) {
                this.showError(`Please complete all required fields:\n${validationErrors.join('\n')}`);
                this.updateSubmitButtonState(false);
                return;
            }
            
            // Enable submit button if validation passes
            this.updateSubmitButtonState(true);

            const reviewData = {
                overallRiskLevel: this.getSelectedRiskLevel(),
                clinicalNotes: this.clinicalNotes.value,
                actionRequired: this.getSelectedAction(),
                actionDeadline: this.actionDeadline.value || null,
                actionNotes: this.actionNotes.value,
                followUpDate: this.followUpDate.value || null,
                isUrgent: this.isUrgentCheckbox.checked
            };

            const response = await fetch(`${API_CONFIG.BASE_URL}/api/assessment-reviews/assessment/${this.assessmentId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(reviewData)
            });

            if (!response.ok) {
                throw new Error(`Failed to save review: ${response.status}`);
            }

            const data = await response.json();
            this.review = data.review;
            
            this.showSuccess('Review saved successfully!');
            
        } catch (error) {
            console.error('Error saving review:', error);
            this.showError('Failed to save review');
        }
    }

    async submitReview() {
        // First save the review
        await this.saveReview();
        
        // Then mark as submitted (you can add additional logic here)
        this.showSuccess('Review submitted successfully!');
        
        // Optionally redirect back to dashboard or assessments list
        setTimeout(() => {
            window.location.href = 'psychologist-dashboard.html';
        }, 2000);
    }

    showSuccess(message) {
        // Create a simple success notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #48bb78;
            color: white;
            padding: 1rem 2rem;
            border-radius: 8px;
            z-index: 1000;
            font-weight: 600;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 3000);
    }

    showError(message) {
        // Create a simple error notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f56565;
            color: white;
            padding: 1rem 2rem;
            border-radius: 8px;
            z-index: 1000;
            font-weight: 600;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 5000);
    }
}

// Global functions for onclick handlers
function selectRiskLevel(element, riskLevel) {
    if (window.reviewManager) {
        window.reviewManager.selectRiskLevel(element, riskLevel);
    }
}

function selectAction(element, action) {
    if (window.reviewManager) {
        window.reviewManager.selectAction(element, action);
    }
}

function saveReview() {
    if (window.reviewManager) {
        window.reviewManager.saveReview();
    }
}

function submitReview() {
    if (window.reviewManager) {
        window.reviewManager.submitReview();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.reviewManager = new AssessmentReviewManager();
});