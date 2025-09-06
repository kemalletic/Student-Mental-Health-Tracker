// Global variables
let currentUser = null;
let unreviewedAssessments = [];
let currentReviewAssessment = null;

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadUnreviewedAssessments();
    setupEventListeners();
});

// Check authentication
function checkAuth() {
    currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if (!currentUser || !currentUser.id) {
        window.location.href = 'login.html';
        return;
    }
    
    if (currentUser.role !== 'psychologist') {
        alert('Access denied. Psychologist role required.');
        window.location.href = 'login.html';
        return;
    }
    
    // Update user name display
    document.getElementById('userName').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    document.getElementById('mobileUserName').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
}

// Setup event listeners
function setupEventListeners() {
    // Logout functionality
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('mobileLogoutBtn').addEventListener('click', logout);
    
    // Review form submission
    document.getElementById('reviewForm').addEventListener('submit', handleReviewSubmission);
    
    // Rating buttons
    document.querySelectorAll('.rating-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            selectRating(this.dataset.rating);
        });
    });
}

// Load unreviewed assessments
async function loadUnreviewedAssessments() {
    try {
        showLoadingState();
        
        const response = await fetch('http://localhost:5000/api/assessments/unreviewed', {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load assessments');
        }

        unreviewedAssessments = await response.json();
        displayAssessments();
        
    } catch (error) {
        console.error('Error loading assessments:', error);
        showError('Failed to load assessments. Please try again.');
    }
}

// Display assessments
function displayAssessments() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const assessmentsList = document.getElementById('assessmentsList');
    
    loadingState.style.display = 'none';
    
    if (!unreviewedAssessments || unreviewedAssessments.length === 0) {
        emptyState.style.display = 'block';
        assessmentsList.innerHTML = '';
        return;
    }
    
    emptyState.style.display = 'none';
    
    let html = '';
    unreviewedAssessments.forEach(assessment => {
        html += createAssessmentCard(assessment);
    });
    
    assessmentsList.innerHTML = html;
}

// Create assessment card HTML
function createAssessmentCard(assessment) {
    const completedDate = new Date(assessment.completedAt).toLocaleDateString();
    const studentName = `${assessment.student.firstName} ${assessment.student.lastName}`;
    const studentInitials = assessment.student.firstName.charAt(0) + assessment.student.lastName.charAt(0);
    
    return `
        <div class="assessment-review-card" data-assessment-id="${assessment.id}">
            <div class="assessment-review-header">
                <div class="assessment-info">
                    <h3 class="assessment-title">${assessment.title}</h3>
                    <div class="assessment-meta">
                        <div class="meta-item">
                            <i class="fas fa-user"></i>
                            <span>Student: ${studentName}</span>
                        </div>
                        <div class="meta-item">
                            <i class="fas fa-calendar-check"></i>
                            <span>Completed: ${completedDate}</span>
                        </div>
                        <div class="meta-item">
                            <i class="fas fa-question-circle"></i>
                            <span>${assessment.questions.length} Questions</span>
                        </div>
                    </div>
                    <div class="student-info">
                        <div class="student-avatar">${studentInitials}</div>
                        <div class="student-details">
                            <h4>${studentName}</h4>
                            <p>${assessment.student.email}</p>
                        </div>
                    </div>
                </div>
                <div class="assessment-actions">
                    <button class="btn btn-primary" onclick="viewAssessmentDetails('${assessment.id}')">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button class="btn btn-success" onclick="startReview('${assessment.id}')">
                        <i class="fas fa-edit"></i> Review
                    </button>
                </div>
            </div>
            
            <div class="questions-section">
                <div class="questions-header">
                    <h4 class="questions-title">Student Responses</h4>
                </div>
                ${createQuestionsPreview(assessment.questions, assessment.answers)}
            </div>
        </div>
    `;
}

// Create questions preview
function createQuestionsPreview(questions, answers) {
    let html = '';
    
    questions.slice(0, 3).forEach((question, index) => {
        const answer = answers.find(a => a.questionId === question.id);
        const answerValue = answer ? answer.answerValue : 'No answer provided';
        
        html += `
            <div class="question-item">
                <div class="question-header">
                    <div class="question-number">${index + 1}</div>
                    <div class="question-text">${question.questionText}</div>
                    <div class="question-type">${question.type}</div>
                </div>
                <div class="answer-section">
                    <div class="answer-label">Answer</div>
                    <div class="answer-value ${getAnswerClass(question.type)}">${formatAnswerValue(answerValue, question.type)}</div>
                </div>
            </div>
        `;
    });
    
    if (questions.length > 3) {
        html += `
            <div class="question-item" style="text-align: center; background: #f8f9fa; border: 2px dashed #e2e8f0;">
                <p style="margin: 0; color: #6c757d; font-weight: 600;">
                    +${questions.length - 3} more questions - Click "View Details" to see all
                </p>
            </div>
        `;
    }
    
    return html;
}

// Get answer CSS class based on question type
function getAnswerClass(questionType) {
    switch (questionType) {
        case 'scale':
            return 'scale-answer';
        case 'multiple_choice':
            return 'choice-answer';
        case 'text':
            return 'text-answer';
        default:
            return 'text-answer';
    }
}

// Format answer value for display
function formatAnswerValue(value, questionType) {
    if (!value) return 'No answer provided';
    
    switch (questionType) {
        case 'scale':
            return `Rating: ${value}`;
        case 'multiple_choice':
            return value;
        case 'text':
            return value.length > 100 ? value.substring(0, 100) + '...' : value;
        default:
            return value;
    }
}

// View assessment details
function viewAssessmentDetails(assessmentId) {
    const assessment = unreviewedAssessments.find(a => a.id == assessmentId);
    if (!assessment) return;
    
    // Create detailed view modal or navigate to detailed page
    showDetailedView(assessment);
}

// Show detailed view modal
function showDetailedView(assessment) {
    const modal = document.createElement('div');
    modal.className = 'review-modal';
    modal.style.display = 'flex';
    
    const studentName = `${assessment.student.firstName} ${assessment.student.lastName}`;
    const completedDate = new Date(assessment.completedAt).toLocaleDateString();
    
    modal.innerHTML = `
        <div class="review-modal-content" style="max-width: 800px;">
            <div class="modal-header">
                <h3 class="modal-title">Assessment Details - ${assessment.title}</h3>
                <button class="close-modal" onclick="this.closest('.review-modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="max-height: 60vh; overflow-y: auto;">
                <div class="assessment-meta" style="margin-bottom: 2rem;">
                    <div class="meta-item">
                        <i class="fas fa-user"></i>
                        <span>Student: ${studentName}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-calendar-check"></i>
                        <span>Completed: ${completedDate}</span>
                    </div>
                </div>
                
                ${createDetailedQuestions(assessment.questions, assessment.answers)}
            </div>
            
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="this.closest('.review-modal').remove()">
                    <i class="fas fa-times"></i> Close
                </button>
                <button type="button" class="btn btn-success" onclick="startReview('${assessment.id}'); this.closest('.review-modal').remove();">
                    <i class="fas fa-edit"></i> Start Review
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Create detailed questions view
function createDetailedQuestions(questions, answers) {
    let html = '';
    
    questions.forEach((question, index) => {
        const answer = answers.find(a => a.questionId === question.id);
        const answerValue = answer ? answer.answerValue : 'No answer provided';
        
        html += `
            <div class="question-item">
                <div class="question-header">
                    <div class="question-number">${index + 1}</div>
                    <div class="question-text">${question.questionText}</div>
                    <div class="question-type">${question.type}</div>
                </div>
                <div class="answer-section">
                    <div class="answer-label">Answer</div>
                    <div class="answer-value ${getAnswerClass(question.type)}">${formatDetailedAnswerValue(answerValue, question.type)}</div>
                </div>
            </div>
        `;
    });
    
    return html;
}

// Format detailed answer value
function formatDetailedAnswerValue(value, questionType) {
    if (!value) return 'No answer provided';
    
    switch (questionType) {
        case 'scale':
            return `Rating: ${value}`;
        case 'multiple_choice':
            return value;
        case 'text':
            return value;
        default:
            return value;
    }
}

// Start review process
function startReview(assessmentId) {
    // Navigate to the review assessment page with the assessment ID
    window.location.href = `review-assessment.html?id=${assessmentId}`;
}

// Select rating
function selectRating(rating) {
    document.querySelectorAll('.rating-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    
    document.querySelector(`[data-rating="${rating}"]`).classList.add('selected');
}

// Close review modal
function closeReviewModal() {
    document.getElementById('reviewModal').style.display = 'none';
    currentReviewAssessment = null;
}

// Handle review submission
async function handleReviewSubmission(e) {
    e.preventDefault();
    
    if (!currentReviewAssessment) return;
    
    const selectedRating = document.querySelector('.rating-btn.selected');
    if (!selectedRating) {
        showNotification('Please select a rating', 'error');
        return;
    }
    
    const rating = selectedRating.dataset.rating;
    const comments = document.getElementById('reviewComments').value.trim();
    const recommendations = document.getElementById('recommendations').value.trim();
    
    if (!comments) {
        showNotification('Please provide comments and feedback', 'error');
        return;
    }
    
    try {
        const reviewData = {
            assessmentId: currentReviewAssessment.id,
            rating: parseInt(rating),
            comments: comments,
            recommendations: recommendations
        };
        
        const response = await fetch('http://localhost:5000/api/assessments/review', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(reviewData)
        });
        
        if (!response.ok) {
            throw new Error('Failed to submit review');
        }
        
        showNotification('Review submitted successfully!', 'success');
        closeReviewModal();
        
        // Remove the reviewed assessment from the list
        unreviewedAssessments = unreviewedAssessments.filter(a => a.id !== currentReviewAssessment.id);
        displayAssessments();
        
    } catch (error) {
        console.error('Error submitting review:', error);
        showNotification('Failed to submit review. Please try again.', 'error');
    }
}

// Show loading state
function showLoadingState() {
    document.getElementById('loadingState').style.display = 'block';
    document.getElementById('emptyState').style.display = 'none';
    document.getElementById('assessmentsList').innerHTML = '';
}

// Show error message
function showError(message) {
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('emptyState').style.display = 'block';
    document.querySelector('#emptyState h3').textContent = 'Error Loading Assessments';
    document.querySelector('#emptyState p').textContent = message;
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 12px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        max-width: 300px;
        word-wrap: break-word;
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
        animation: slideInRight 0.3s ease-out;
    `;
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.background = 'linear-gradient(135deg, #48bb78, #38a169)';
            break;
        case 'error':
            notification.style.background = 'linear-gradient(135deg, #f56565, #e53e3e)';
            break;
        case 'warning':
            notification.style.background = 'linear-gradient(135deg, #ed8936, #dd6b20)';
            break;
        default:
            notification.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Add slide in animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideInRight 0.3s ease-out reverse';
        setTimeout(() => {
            notification.remove();
            style.remove();
        }, 300);
    }, 5000);
}

// Logout functionality
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}
