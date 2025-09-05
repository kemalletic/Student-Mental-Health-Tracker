// Global variables
let questionCounter = 0;
let patients = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadPatients();
    addQuestion(); // Add first question by default
});

// Check authentication
function checkAuth() {
    const token = localStorage.getItem('authToken');
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    if (currentUser.role !== 'psychologist') {
        alert('Access denied. Psychologist role required.');
        window.location.href = 'login.html';
        return;
    }
}

// Load patients for the psychologist
async function loadPatients() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('http://localhost:5000/api/assessments/patients', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load patients');
        }

        patients = await response.json();
        populatePatientSelect();
    } catch (error) {
        console.error('Error loading patients:', error);
        showNotification('Error loading patients. Please try again.', 'error');
    }
}

// Populate patient select dropdown
function populatePatientSelect() {
    const select = document.getElementById('studentSelect');
    select.innerHTML = '<option value="">Choose a student...</option>';
    
    patients.forEach(patient => {
        const option = document.createElement('option');
        option.value = patient.id;
        option.textContent = `${patient.firstName} ${patient.lastName} - ${patient.institution || 'No Institution'}`;
        select.appendChild(option);
    });
}

// Add a new question to the assessment
function addQuestion() {
    questionCounter++;
    
    const questionsContainer = document.getElementById('questionsContainer');
    const questionDiv = document.createElement('div');
    questionDiv.className = 'question-container';
    questionDiv.id = `question-${questionCounter}`;
    
    questionDiv.innerHTML = `
        <div class="question-header">
            <h4>Question ${questionCounter}</h4>
            <button type="button" class="btn btn-danger" onclick="removeQuestion(${questionCounter})">
                Remove
            </button>
        </div>
        
        <div class="form-group">
            <label>Question Type:</label>
            <div class="question-type-selector">
                <div class="type-option active" data-type="scale" onclick="selectQuestionType(this, ${questionCounter})">
                    Scale (1-5)
                </div>
                <div class="type-option" data-type="text" onclick="selectQuestionType(this, ${questionCounter})">
                    Text Input
                </div>
                <div class="type-option" data-type="multiple_choice" onclick="selectQuestionType(this, ${questionCounter})">
                    Multiple Choice
                </div>
            </div>
        </div>
        
        <div class="form-group">
            <label>Question Text:</label>
            <textarea class="form-control question-text" rows="3" placeholder="Enter your question here..." required></textarea>
        </div>
        
        <div class="form-group">
            <label>
                <input type="checkbox" class="question-required" checked> Required question
            </label>
        </div>
        
        <div class="question-specific-fields" id="fields-${questionCounter}">
            <!-- Scale question fields -->
            <div class="scale-fields">
                <div class="form-group">
                    <label>Scale Labels (Optional):</label>
                    <div class="scale-options">
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="1" placeholder="1" value="Not at all">
                            <small>1</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="2" placeholder="2" value="Rarely">
                            <small>2</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="3" placeholder="3" value="Sometimes">
                            <small>3</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="4" placeholder="4" value="Nearly every day">
                            <small>4</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="5" placeholder="5" value="Every day">
                            <small>5</small>
                        </div>
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Risk Weight:</label>
                    <input type="number" class="form-control risk-weight-input" value="1" min="1" max="5">
                    <small>How much weight this question carries in risk assessment (1-5)</small>
                </div>
                
                <div class="form-group">
                    <label>Critical Threshold:</label>
                    <input type="number" class="form-control critical-threshold-input" value="5" min="1" max="5">
                    <small>Value above which triggers critical risk alert</small>
                </div>
            </div>
        </div>
    `;
    
    questionsContainer.appendChild(questionDiv);
}

// Select question type
function selectQuestionType(element, questionId) {
    // Remove active class from all type options in this question
    const questionDiv = document.getElementById(`question-${questionId}`);
    questionDiv.querySelectorAll('.type-option').forEach(opt => opt.classList.remove('active'));
    
    // Add active class to selected option
    element.classList.add('active');
    
    // Show/hide relevant fields based on type
    const questionType = element.dataset.type;
    const fieldsDiv = document.getElementById(`fields-${questionId}`);
    
    if (questionType === 'scale') {
        fieldsDiv.innerHTML = `
            <div class="scale-fields">
                <div class="form-group">
                    <label>Scale Labels (Optional):</label>
                    <div class="scale-options">
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="1" placeholder="1" value="Not at all">
                            <small>1</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="2" placeholder="2" value="Rarely">
                            <small>2</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="3" placeholder="3" value="Sometimes">
                            <small>3</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="4" placeholder="4" value="Nearly every day">
                            <small>4</small>
                        </div>
                        <div class="scale-option">
                            <input type="text" class="scale-label" data-value="5" placeholder="5" value="Every day">
                            <small>5</small>
                        </div>
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Risk Weight:</label>
                    <input type="number" class="form-control risk-weight-input" value="1" min="1" max="5">
                    <small>How much weight this question carries in risk assessment (1-5)</small>
                </div>
                
                <div class="form-group">
                    <label>Critical Threshold:</label>
                    <input type="number" class="form-control critical-threshold-input" value="5" min="1" max="5">
                    <small>Value above which triggers critical risk alert</small>
                </div>
            </div>
        `;
    } else if (questionType === 'text') {
        fieldsDiv.innerHTML = `
            <div class="text-fields">
                <div class="form-group">
                    <label>Risk Weight:</label>
                    <input type="number" class="form-control risk-weight-input" value="1" min="1" max="5">
                    <small>How much weight this question carries in risk assessment (1-5)</small>
                </div>
            </div>
        `;
    } else if (questionType === 'multiple_choice') {
        fieldsDiv.innerHTML = `
            <div class="multiple-choice-fields">
                <div class="form-group">
                    <label>Options:</label>
                    <div class="options-container">
                        <div class="option-item">
                            <input type="text" class="form-control option-text" placeholder="Option 1" value="Yes">
                            <input type="number" class="form-control option-value" placeholder="Value" value="1">
                        </div>
                        <div class="option-item">
                            <input type="text" class="form-control option-text" placeholder="Option 2" value="No">
                            <input type="number" class="form-control option-value" placeholder="Value" value="0">
                        </div>
                    </div>
                    <button type="button" class="btn btn-secondary" onclick="addOption(${questionId})">+ Add Option</button>
                </div>
                
                <div class="form-group">
                    <label>Risk Weight:</label>
                    <input type="number" class="form-control risk-weight-input" value="1" min="1" max="5">
                    <small>How much weight this question carries in risk assessment (1-5)</small>
                </div>
            </div>
        `;
    }
}

// Add option for multiple choice questions
function addOption(questionId) {
    const optionsContainer = document.querySelector(`#question-${questionId} .options-container`);
    const optionDiv = document.createElement('div');
    optionDiv.className = 'option-item';
    optionDiv.style.display = 'flex';
    optionDiv.style.gap = '10px';
    optionDiv.style.marginBottom = '10px';
    
    optionDiv.innerHTML = `
        <input type="text" class="form-control option-text" placeholder="Option text" style="flex: 1;">
        <input type="number" class="form-control option-value" placeholder="Value" style="width: 100px;">
        <button type="button" class="btn btn-danger" onclick="this.parentElement.remove()">Remove</button>
    `;
    
    optionsContainer.appendChild(optionDiv);
}

// Remove a question
function removeQuestion(questionId) {
    const questionDiv = document.getElementById(`question-${questionId}`);
    questionDiv.remove();
    
    // Renumber remaining questions
    renumberQuestions();
}

// Renumber questions after removal
function renumberQuestions() {
    const questions = document.querySelectorAll('.question-container');
    questions.forEach((question, index) => {
        const questionNumber = index + 1;
        question.id = `question-${questionNumber}`;
        question.querySelector('h4').textContent = `Question ${questionNumber}`;
        
        // Update onclick handlers
        const removeBtn = question.querySelector('.btn-danger');
        removeBtn.onclick = () => removeQuestion(questionNumber);
        
        // Update fields div id
        const fieldsDiv = question.querySelector('.question-specific-fields');
        fieldsDiv.id = `fields-${questionNumber}`;
        
        // Update addOption calls
        const addOptionBtn = question.querySelector('.btn-secondary');
        if (addOptionBtn && addOptionBtn.textContent.includes('Add Option')) {
            addOptionBtn.onclick = () => addOption(questionNumber);
        }
    });
    
    questionCounter = questions.length;
}

// Collect all question data
function collectQuestionsData() {
    const questions = [];
    const questionDivs = document.querySelectorAll('.question-container');
    
    questionDivs.forEach((div, index) => {
        const questionType = div.querySelector('.type-option.active').dataset.type;
        const questionText = div.querySelector('.question-text').value.trim();
        const isRequired = div.querySelector('.question-required').checked;
        
        if (!questionText) {
            throw new Error(`Question ${index + 1} text is required`);
        }
        
        const questionData = {
            type: questionType,
            questionText: questionText,
            isRequired: isRequired,
            order: index + 1
        };
        
        // Add type-specific data
        if (questionType === 'scale') {
            const scaleLabels = {};
            div.querySelectorAll('.scale-label').forEach(label => {
                const value = label.dataset.value;
                const text = label.value.trim();
                if (text) {
                    scaleLabels[value] = text;
                }
            });
            
            questionData.scaleMin = 1;
            questionData.scaleMax = 5;
            questionData.scaleLabels = scaleLabels;
            questionData.riskWeight = parseInt(div.querySelector('.risk-weight-input').value) || 1;
            questionData.criticalThreshold = parseInt(div.querySelector('.critical-threshold-input').value) || 5;
        } else if (questionType === 'text') {
            questionData.riskWeight = parseInt(div.querySelector('.risk-weight-input').value) || 1;
        } else if (questionType === 'multiple_choice') {
            const options = [];
            div.querySelectorAll('.option-item').forEach(item => {
                const text = item.querySelector('.option-text').value.trim();
                const value = item.querySelector('.option-value').value;
                if (text && value !== '') {
                    options.push({ text, value: parseInt(value) });
                }
            });
            
            if (options.length < 2) {
                throw new Error(`Question ${index + 1} must have at least 2 options`);
            }
            
            questionData.options = options;
            questionData.riskWeight = parseInt(div.querySelector('.risk-weight-input').value) || 1;
        }
        
        questions.push(questionData);
    });
    
    return questions;
}

// Validate form data
function validateForm() {
    const studentId = document.getElementById('studentSelect').value;
    const title = document.getElementById('assessmentTitle').value.trim();
    
    if (!studentId) {
        showNotification('Please select a student.', 'error');
        return false;
    }
    
    if (!title) {
        showNotification('Please enter an assessment title.', 'error');
        return false;
    }
    
    const questions = document.querySelectorAll('.question-container');
    if (questions.length === 0) {
        showNotification('Please add at least one question.', 'error');
        return false;
    }
    
    try {
        collectQuestionsData();
    } catch (error) {
        showNotification(error.message, 'error');
        return false;
    }
    
    return true;
}

// Create the assessment
async function createAssessment() {
    if (!validateForm()) {
        return;
    }
    
    try {
        const token = localStorage.getItem('authToken');
        const assessmentData = {
            studentId: document.getElementById('studentSelect').value,
            title: document.getElementById('assessmentTitle').value.trim(),
            description: document.getElementById('assessmentDescription').value.trim(),
            dueDate: document.getElementById('dueDate').value || null,
            isUrgent: document.getElementById('isUrgent').checked,
            questions: collectQuestionsData()
        };
        
        const response = await fetch('http://localhost:5000/api/assessments/create', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(assessmentData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create assessment');
        }
        
        const result = await response.json();
        showNotification('Assessment created successfully!', 'success');
        
        // Redirect to psychologist dashboard
        setTimeout(() => {
            window.location.href = 'psychologist-dashboard.html';
        }, 1500);
        
    } catch (error) {
        console.error('Error creating assessment:', error);
        showNotification(error.message, 'error');
    }
}

// Save as draft (placeholder function)
function saveDraft() {
    showNotification('Draft saving functionality coming soon!', 'info');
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
