// Global variables
let currentAssessment = null;
let currentQuestionIndex = 0;
let answers = {};
let questions = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadAssessment();
});

// Check authentication
function checkAuth() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if (!currentUser || !currentUser.id) {
        window.location.href = 'login.html';
        return;
    }
    
    if (currentUser.role !== 'student') {
        alert('Access denied. Student role required.');
        window.location.href = 'login.html';
        return;
    }
}

// Load assessment from URL parameters or show available assessments
async function loadAssessment() {
    const urlParams = new URLSearchParams(window.location.search);
    const assessmentId = urlParams.get('id');
    
    if (assessmentId) {
        await loadSpecificAssessment(assessmentId);
    } else {
        // Show available assessments
        await loadAvailableAssessments();
    }
}

// Load available assessments for the student
async function loadAvailableAssessments() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const response = await fetch('http://localhost:5000/api/assessments/student/pending', {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const assessments = await response.json();
            displayAvailableAssessments(assessments);
        } else {
            console.error('Failed to load assessments');
            document.querySelector('.assessment-container').innerHTML = '<div class="error">Failed to load assessments</div>';
        }
    } catch (error) {
        console.error('Error loading assessments:', error);
        document.querySelector('.assessment-container').innerHTML = '<div class="error">Error loading assessments</div>';
    }
}

// Display available assessments
function displayAvailableAssessments(assessments) {
    const container = document.querySelector('.assessment-container');
    
    if (!assessments || assessments.length === 0) {
        container.innerHTML = `
            <div class="assessment-welcome">
                <h1><i class="fas fa-clipboard-list"></i> Available Assessments</h1>
                <p>No pending assessments at this time.</p>
            </div>
            <div class="assessment-header">
                <div class="assessment-title">No Assessments Available</div>
                <div class="assessment-description">You don't have any pending assessments at the moment. Check back later or contact your psychologist if you're expecting an assessment.</div>
                <button onclick="window.location.href='student-dashboard.html'" class="btn btn-primary" style="margin-top: 2rem;">
                    <i class="fas fa-arrow-left"></i> Back to Dashboard
                </button>
            </div>
        `;
        return;
    }
    
    let html = `
        <div class="assessment-welcome">
            <h1><i class="fas fa-clipboard-list"></i> Available Assessments</h1>
            <p>Select an assessment to begin your mental health evaluation</p>
        </div>
    `;
    
    assessments.forEach(assessment => {
        const dueDate = assessment.dueDate ? new Date(assessment.dueDate).toLocaleDateString() : 'No due date';
        const isOverdue = assessment.dueDate && new Date(assessment.dueDate) < new Date();
        
        html += `
            <div class="assessment-card">
                <div class="assessment-info">
                    <h3>${assessment.title}</h3>
                    <p>${assessment.description || 'No description available'}</p>
                    <div class="assessment-meta">
                        <span><i class="fas fa-user-md"></i> ${assessment.psychologist?.firstName} ${assessment.psychologist?.lastName}</span>
                        <span><i class="fas fa-calendar"></i> Due: ${dueDate}</span>
                        ${isOverdue ? '<span class="overdue"><i class="fas fa-exclamation-triangle"></i> Overdue</span>' : ''}
                    </div>
                </div>
                <div class="assessment-actions">
                    <button class="btn btn-primary" onclick="startAssessment('${assessment.id}')">
                        <i class="fas fa-play"></i> Start Assessment
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Start a specific assessment
function startAssessment(assessmentId) {
    // Validate assessment ID
    if (!assessmentId || assessmentId === 'undefined' || assessmentId === 'null') {
        console.error('Invalid assessment ID:', assessmentId);
        showNotification('Invalid assessment ID. Please try again.', 'error');
        return;
    }
    
    // Sanitize the assessment ID to prevent XSS
    const sanitizedId = String(assessmentId).replace(/[^a-zA-Z0-9_-]/g, '');
    if (sanitizedId !== String(assessmentId)) {
        console.error('Assessment ID contains invalid characters:', assessmentId);
        showNotification('Invalid assessment ID format.', 'error');
        return;
    }
    
    window.location.href = `take-assessment.html?id=${encodeURIComponent(assessmentId)}`;
}

// Load a specific assessment
async function loadSpecificAssessment(assessmentId) {
    try {
        // Validate assessment ID
        if (!assessmentId || assessmentId === 'undefined' || assessmentId === 'null') {
            throw new Error('Invalid assessment ID');
        }
        
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const response = await fetch(`http://localhost:5000/api/assessments/${encodeURIComponent(assessmentId)}`, {
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Assessment not found');
            } else if (response.status === 403) {
                throw new Error('You do not have permission to access this assessment');
            } else {
                throw new Error('Failed to load assessment');
            }
        }

        currentAssessment = await response.json();
        questions = currentAssessment.questions || [];
        
        if (questions.length === 0) {
            showNotification('This assessment has no questions.', 'error');
            return;
        }

        displayAssessment();
        displayQuestion(0);
        updateProgress();
        
    } catch (error) {
        console.error('Error loading assessment:', error);
        showNotification(error.message || 'Error loading assessment. Please try again.', 'error');
        
        // Redirect back to available assessments after error
        setTimeout(() => {
            window.location.href = 'take-assessment.html';
        }, 2000);
    }
}

// Display assessment header information
function displayAssessment() {
    document.getElementById('assessmentTitle').textContent = currentAssessment.title;
    document.getElementById('assessmentDescription').textContent = currentAssessment.description || 'No description provided';
    document.getElementById('psychologistName').textContent = `${currentAssessment.psychologist.firstName} ${currentAssessment.psychologist.lastName}`;
    
    if (currentAssessment.dueDate) {
        const dueDate = new Date(currentAssessment.dueDate);
        document.getElementById('dueDate').textContent = dueDate.toLocaleDateString();
    } else {
        document.getElementById('dueDate').textContent = 'No due date';
    }
    
    // Hide loading message and show content
    document.getElementById('loadingMessage').style.display = 'none';
    document.getElementById('assessmentContent').style.display = 'block';
}

// Display a specific question
function displayQuestion(questionIndex) {
    if (questionIndex < 0 || questionIndex >= questions.length) {
        return;
    }
    
    currentQuestionIndex = questionIndex;
    const question = questions[questionIndex];
    
    const questionsContainer = document.getElementById('questionsContainer');
    questionsContainer.innerHTML = '';
    
    const questionCard = document.createElement('div');
    questionCard.className = 'question-card';
    
    questionCard.innerHTML = `
        <div class="question-number">Question ${questionIndex + 1} of ${questions.length}</div>
        <div class="question-text">${question.questionText}</div>
        ${question.isRequired ? '<div class="question-required">* Required</div>' : ''}
        <div class="answer-options">
            ${generateAnswerOptions(question, questionIndex)}
        </div>
    `;
    
    questionsContainer.appendChild(questionCard);
    
    // Load existing answer if available
    loadExistingAnswer(questionIndex);
    
    // Update navigation buttons
    updateNavigationButtons();
    
    // Update progress
    updateProgress();
}

// Generate answer options based on question type
function generateAnswerOptions(question, questionIndex) {
    switch (question.type) {
        case 'scale':
            return generateScaleOptions(question, questionIndex);
        case 'text':
            return generateTextInput(question, questionIndex);
        case 'multiple_choice':
            return generateMultipleChoiceOptions(question, questionIndex);
        default:
            return '<p>Unsupported question type</p>';
    }
}

// Generate scale options (1-5)
function generateScaleOptions(question, questionIndex) {
    let optionsHtml = '<div class="scale-options">';
    
    // Handle both object and string cases for scaleLabels
    let scaleLabels = question.scaleLabels;
    if (typeof scaleLabels === 'string') {
        try {
            scaleLabels = JSON.parse(scaleLabels);
        } catch (error) {
            console.error('Error parsing scaleLabels JSON:', error);
            scaleLabels = {};
        }
    }
    
    for (let i = 1; i <= 5; i++) {
        const label = scaleLabels && scaleLabels[i] ? scaleLabels[i] : `Option ${i}`;
        optionsHtml += `
            <div class="scale-option" data-value="${i}" onclick="selectScaleOption(this, ${questionIndex}, '${i}')">
                <div class="scale-value">${i}</div>
                <div class="scale-label">${label}</div>
            </div>
        `;
    }
    
    optionsHtml += '</div>';
    return optionsHtml;
}

// Generate text input field
function generateTextInput(question, questionIndex) {
    return `
        <textarea 
            class="text-input" 
            placeholder="Type your answer here..."
            onchange="saveTextAnswer(${questionIndex}, this.value)"
        ></textarea>
    `;
}

// Generate multiple choice options
function generateMultipleChoiceOptions(question, questionIndex) {
    let optionsHtml = '<div class="multiple-choice-options">';
    
    // Handle both array and string cases for options
    let options = question.options;
    if (typeof options === 'string') {
        try {
            options = JSON.parse(options);
        } catch (error) {
            console.error('Error parsing options JSON:', error);
            options = [];
        }
    }
    
    if (options && Array.isArray(options) && options.length > 0) {
        options.forEach((option, index) => {
            optionsHtml += `
                <div class="choice-option" onclick="selectChoiceOption(this, ${questionIndex}, '${option.value}')">
                    <input type="radio" name="question_${questionIndex}" value="${option.value}">
                    <span>${option.text}</span>
                </div>
            `;
        });
    } else {
        optionsHtml += '<p>No options available</p>';
    }
    
    optionsHtml += '</div>';
    return optionsHtml;
}

// Select scale option
function selectScaleOption(element, questionIndex, value) {
    // Remove selected class from all options
    const questionCard = element.closest('.question-card');
    questionCard.querySelectorAll('.scale-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    // Add selected class to clicked option
    element.classList.add('selected');
    
    // Save answer
    saveAnswer(questionIndex, value);
}

// Select choice option
function selectChoiceOption(element, questionIndex, value) {
    // Remove selected class from all options
    const questionCard = element.closest('.question-card');
    questionCard.querySelectorAll('.choice-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    
    // Add selected class to clicked option
    element.classList.add('selected');
    
    // Check the radio button
    element.querySelector('input[type="radio"]').checked = true;
    
    // Save answer
    saveAnswer(questionIndex, value);
}

// Save text answer
function saveTextAnswer(questionIndex, value) {
    saveAnswer(questionIndex, value);
}

// Save answer to global answers object
function saveAnswer(questionIndex, value) {
    answers[questionIndex] = value;
    updateProgress();
}

// Load existing answer for a question
function loadExistingAnswer(questionIndex) {
    const savedAnswer = answers[questionIndex];
    if (savedAnswer === undefined) return;
    
    const question = questions[questionIndex];
    
    if (question.type === 'scale') {
        const option = document.querySelector(`.scale-option[data-value="${savedAnswer}"]`);
        if (option) {
            option.classList.add('selected');
        }
    } else if (question.type === 'text') {
        const textarea = document.querySelector('.text-input');
        if (textarea) {
            textarea.value = savedAnswer;
        }
    } else if (question.type === 'multiple_choice') {
        const option = document.querySelector(`input[name="question_${questionIndex}"][value="${savedAnswer}"]`);
        if (option) {
            option.checked = true;
            option.closest('.choice-option').classList.add('selected');
        }
    }
}

// Navigate to next question
function nextQuestion() {
    if (currentQuestionIndex < questions.length - 1) {
        // Check if current question is answered (if required)
        const currentQuestion = questions[currentQuestionIndex];
        if (currentQuestion.isRequired && !answers[currentQuestionIndex]) {
            showNotification('Please answer this question before continuing.', 'error');
            return;
        }
        
        displayQuestion(currentQuestionIndex + 1);
    } else {
        // Last question - show submit section
        showSubmitSection();
    }
}

// Navigate to previous question
function previousQuestion() {
    if (currentQuestionIndex > 0) {
        displayQuestion(currentQuestionIndex - 1);
    }
}

// Show submit section
function showSubmitSection() {
    document.getElementById('submitSection').style.display = 'block';
    document.getElementById('nextBtn').style.display = 'none';
    document.getElementById('prevBtn').style.display = 'none';
}

// Update navigation buttons
function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    prevBtn.disabled = currentQuestionIndex === 0;
    
    if (currentQuestionIndex === questions.length - 1) {
        nextBtn.textContent = 'Review & Submit';
    } else {
        nextBtn.textContent = 'Next →';
    }
}

// Update progress bar
function updateProgress() {
    const answeredCount = Object.keys(answers).length;
    const totalQuestions = questions.length;
    const percentage = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
    
    document.getElementById('progressPercentage').textContent = `${percentage}%`;
    document.getElementById('progressFill').style.width = `${percentage}%`;
}

// Submit the assessment
async function submitAssessment() {
    // Validate all required questions are answered
    const requiredQuestions = questions.filter(q => q.isRequired);
    const unansweredRequired = requiredQuestions.filter(q => {
        const questionIndex = questions.indexOf(q);
        return !answers[questionIndex];
    });
    
    if (unansweredRequired.length > 0) {
        showNotification(`Please answer all required questions before submitting.`, 'error');
        return;
    }
    
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const assessmentData = {
            answers: Object.keys(answers).map(questionIndex => ({
                questionId: questions[parseInt(questionIndex)].id,
                answerValue: answers[parseInt(questionIndex)]
            }))
        };
        
        const response = await fetch(`http://localhost:5000/api/assessments/${currentAssessment.id}/submit`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${btoa(JSON.stringify(currentUser))}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(assessmentData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to submit assessment');
        }
        
        showNotification('Assessment submitted successfully!', 'success');
        
        // Redirect to student dashboard
        setTimeout(() => {
            window.location.href = 'student-dashboard.html';
        }, 1500);
        
    } catch (error) {
        console.error('Error submitting assessment:', error);
        showNotification(error.message, 'error');
    }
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
        border-radius: 5px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        max-width: 300px;
        word-wrap: break-word;
    `;
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.backgroundColor = '#28a745';
            break;
        case 'error':
            notification.style.backgroundColor = '#dc3545';
            break;
        case 'warning':
            notification.style.backgroundColor = '#ffc107';
            notification.style.color = '#333';
            break;
        default:
            notification.style.backgroundColor = '#17a2b8';
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Remove notification after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Logout functionality
document.getElementById('logoutBtn').addEventListener('click', function(e) {
    e.preventDefault();
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
});
