// Patients page functionality
class PatientsPage {
    constructor() {
        this.currentUser = null;
        this.currentCall = null;
        this.socket = null;
        this.init();
    }

    init() {
        console.log('Patients page loaded');
        
        // Check if user is logged in
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser || this.currentUser.role !== 'psychologist') {
            window.location.href = 'login.html';
            return;
        }
        
        this.initializeWebSocket();
        this.setupEventListeners();
        this.loadNotifications();
    }

    initializeWebSocket() {
        // Initialize WebSocket connection
        this.socket = io('http://localhost:5000');
        
        this.socket.on('connect', () => {
            console.log('Connected to WebSocket server');
            // Join psychologist room
            const roomName = `psychologist_${this.currentUser.id}`;
            console.log('🔍 Debug - Joining room:', roomName);
            this.socket.emit('joinRoom', roomName);
        });

        this.socket.on('callResponseFromStudent', (data) => {
            console.log('🔍 Debug - Received callResponseFromStudent:', data);
            this.handleCallResponse(data);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from WebSocket server');
        });
    }

    setupEventListeners() {
        // Handle logout
        const logoutBtn = document.getElementById('logoutBtn');
        const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                localStorage.removeItem('currentUser');
                localStorage.removeItem('authToken');
                window.location.href = 'login.html';
            });
        }
        
        if (mobileLogoutBtn) {
            mobileLogoutBtn.addEventListener('click', () => {
                localStorage.removeItem('currentUser');
                localStorage.removeItem('authToken');
                window.location.href = 'login.html';
            });
        }
    }

    // Initiate call to student
    async initiateCall(studentId, studentName) {
        if (this.currentCall) {
            this.showNotification('You already have an active call', 'error');
            return;
        }

        try {
            // Show call interface
            this.showCallInterface(studentName);

            // Create token using browser's btoa function
            const token = btoa(JSON.stringify(this.currentUser));
            console.log('🔍 Debug - Token created:', token);

            // Make API call to initiate call
            const response = await fetch('http://localhost:5000/api/calls/initiate-to-student', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    studentId: studentId
                })
            });

            console.log('🔍 Debug - Response status:', response.status);
            const data = await response.json();
            console.log('🔍 Debug - Response data:', data);

            if (data.success) {
                this.currentCall = data.callRequest;
                this.startCallTimeout();
                this.showNotification('Call request sent successfully', 'success');
            } else {
                this.hideCallInterface();
                this.showNotification(data.message || 'Failed to initiate call', 'error');
            }

        } catch (error) {
            console.error('Error initiating call:', error);
            this.hideCallInterface();
            this.showNotification('Failed to initiate call', 'error');
        }
    }

    showCallInterface(studentName) {
        const callInterface = document.getElementById('callInterface');
        if (callInterface) {
            const studentNameElement = callInterface.querySelector('.student-name');
            if (studentNameElement) {
                studentNameElement.textContent = studentName;
            }
            callInterface.style.display = 'flex';
        }
    }

    hideCallInterface() {
        const callInterface = document.getElementById('callInterface');
        if (callInterface) {
            callInterface.style.display = 'none';
        }
    }

    startCallTimeout() {
        // 30 second timeout
        setTimeout(() => {
            if (this.currentCall && this.currentCall.status === 'pending') {
                this.hideCallInterface();
                this.showCallResponseModal('timeout', 'Call timed out - no response from student');
                this.currentCall = null;
            }
        }, 30000);
    }

    handleCallResponse(data) {
        console.log('🔍 Debug - handleCallResponse called with:', data);
        const { responseData } = data;
        console.log('🔍 Debug - responseData:', responseData);
        console.log('🔍 Debug - responseData.studentId:', responseData.studentId);
        console.log('🔍 Debug - responseData.studentName:', responseData.studentName);
        
        this.hideCallInterface();
        
        if (responseData.response === 'accepted') {
            console.log('🔍 Debug - Call accepted, showing meeting interface');
            this.showCallAccepted(responseData.studentName, responseData.studentId);
        } else {
            console.log('🔍 Debug - Call declined');
            this.showCallDeclined(responseData.studentName);
        }
        
        this.currentCall = null;
    }

    // Show call accepted response
    showCallAccepted(studentName, studentId) {
        console.log('🔍 Debug - showCallAccepted called with studentName:', studentName, 'studentId:', studentId);
        this.showCallResponseModal('accepted', `${studentName} accepted your call. Create a meeting and share the link.`);
        // Show meeting link creation interface
        console.log('🔍 Debug - About to show meeting link interface');
        this.showMeetingLinkInterface(studentName, studentId);
    }

    // Show call declined response
    showCallDeclined(studentName) {
        this.showCallResponseModal('declined', `${studentName} declined your call`);
    }

    generateMeetingLink(studentId) {
        // Generate Google Meet link
        const meetingId = this.generateUniqueMeetingId();
        const meetingLink = `https://meet.google.com/${meetingId}`;
        
        // Open meeting link in new tab
        window.open(meetingLink, '_blank');
        
        // Send meeting link to student
        if (studentId) {
            this.sendMeetingLinkToStudent(meetingLink, meetingId, studentId);
        } else {
            console.warn('No student ID provided for meeting link generation');
        }
    }

    generateUniqueMeetingId() {
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const part1 = this.generateRandomString(chars, 3);
        const part2 = this.generateRandomString(chars, 4);
        const part3 = this.generateRandomString(chars, 3);
        return `${part1}-${part2}-${part3}`;
    }

    generateRandomString(chars, length) {
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    async sendMeetingLinkToStudent(meetingLink, meetingId, studentId) {
        try {
            console.log('🔍 Debug - sendMeetingLinkToStudent called with:', { meetingLink, meetingId, studentId });
            const token = btoa(JSON.stringify(this.currentUser));
            
            const requestBody = {
                meetingLink: meetingLink,
                meetingId: meetingId,
                studentId: studentId
            };
            console.log('🔍 Debug - Request body:', requestBody);
            
            const response = await fetch('http://localhost:5000/api/calls/send-meeting-link-to-student', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();
            if (data.success) {
                console.log('Meeting link sent to student successfully');
                this.showNotification('Meeting link sent to student!', 'success');
            } else {
                console.error('Failed to send meeting link to student:', data.message);
                this.showNotification('Failed to send meeting link to student', 'error');
            }
        } catch (error) {
            console.error('Error sending meeting link to student:', error);
            this.showNotification('Error sending meeting link to student', 'error');
        }
    }

    showCallResponseModal(type, message) {
        const modal = document.getElementById('callResponseModal');
        if (modal) {
            const messageElement = modal.querySelector('.response-message');
            const iconElement = modal.querySelector('.response-icon');
            
            if (messageElement) {
                messageElement.textContent = message;
            }
            
            if (iconElement) {
                iconElement.className = 'response-icon';
                if (type === 'accepted') {
                    iconElement.classList.add('fas', 'fa-check-circle', 'success');
                } else if (type === 'declined') {
                    iconElement.classList.add('fas', 'fa-times-circle', 'error');
                } else if (type === 'timeout') {
                    iconElement.classList.add('fas', 'fa-clock', 'warning');
                }
            }
            
            modal.style.display = 'flex';
            
            // Auto-hide after 5 seconds
            setTimeout(() => {
                modal.style.display = 'none';
            }, 5000);
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Remove notification after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Show meeting link interface for psychologist to send link
    showMeetingLinkInterface(studentName, studentId) {
        console.log('🔍 Debug - showMeetingLinkInterface called with studentName:', studentName, 'studentId:', studentId);
        this.currentStudentId = studentId; // Store student ID for later use
        // Create meeting link interface modal
        const modal = document.createElement('div');
        modal.id = 'meetingLinkModal';
        modal.className = 'meeting-link-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Create Meeting Link</h3>
                    <button class="close-btn" onclick="this.closest('.meeting-link-modal').remove()">&times;</button>
                </div>
                <div class="modal-body">
                    <p>${studentName} accepted your call. Create a meeting link to start the video call.</p>
                    <div class="meeting-options">
                        <button class="meeting-btn" id="createGoogleMeetBtn">
                            <i class="fas fa-video"></i>
                            Create Google Meet
                        </button>
                        <button class="meeting-btn" id="createCustomLinkBtn">
                            <i class="fas fa-link"></i>
                            Use Custom Link
                        </button>
                    </div>
                    <div class="meeting-link-section" id="meetingLinkSection" style="display: none;">
                        <label for="meetingLinkInput">Meeting Link:</label>
                        <div class="input-group">
                            <input type="text" id="meetingLinkInput" placeholder="https://meet.google.com/xxx-yyyy-zzz" readonly>
                            <button class="copy-btn" id="copyMeetingLinkBtn">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                        <div class="meeting-actions">
                            <button class="action-btn primary" id="openMeetingBtn">
                                <i class="fas fa-external-link-alt"></i>
                                Open Meeting
                            </button>
                            <button class="action-btn secondary" id="sendMeetingLinkBtn">
                                <i class="fas fa-paper-plane"></i>
                                Send to Student
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        this.addMeetingLinkEventListeners(studentName);
    }

    addMeetingLinkEventListeners(studentName) {
        const createGoogleMeetBtn = document.getElementById('createGoogleMeetBtn');
        const createCustomLinkBtn = document.getElementById('createCustomLinkBtn');
        const meetingLinkSection = document.getElementById('meetingLinkSection');
        const meetingLinkInput = document.getElementById('meetingLinkInput');
        const copyMeetingLinkBtn = document.getElementById('copyMeetingLinkBtn');
        const openMeetingBtn = document.getElementById('openMeetingBtn');
        const sendMeetingLinkBtn = document.getElementById('sendMeetingLinkBtn');

        if (createGoogleMeetBtn) {
            createGoogleMeetBtn.addEventListener('click', () => {
                const meetingId = this.generateUniqueMeetingId();
                const meetingLink = `https://meet.google.com/${meetingId}`;
                
                if (meetingLinkInput) {
                    meetingLinkInput.value = meetingLink;
                }
                
                if (meetingLinkSection) {
                    meetingLinkSection.style.display = 'block';
                }
            });
        }

        if (createCustomLinkBtn) {
            createCustomLinkBtn.addEventListener('click', () => {
                if (meetingLinkInput) {
                    meetingLinkInput.value = '';
                    meetingLinkInput.readOnly = false;
                    meetingLinkInput.placeholder = 'Enter your meeting link...';
                }
                
                if (meetingLinkSection) {
                    meetingLinkSection.style.display = 'block';
                }
            });
        }

        if (copyMeetingLinkBtn) {
            copyMeetingLinkBtn.addEventListener('click', () => {
                if (meetingLinkInput && meetingLinkInput.value) {
                    this.copyToClipboard(meetingLinkInput.value);
                    this.showNotification('Meeting link copied to clipboard!', 'success');
                }
            });
        }

        if (openMeetingBtn) {
            openMeetingBtn.addEventListener('click', () => {
                if (meetingLinkInput && meetingLinkInput.value) {
                    window.open(meetingLinkInput.value, '_blank');
                }
            });
        }

        if (sendMeetingLinkBtn) {
            sendMeetingLinkBtn.addEventListener('click', async () => {
                if (meetingLinkInput && meetingLinkInput.value) {
                    const meetingId = meetingLinkInput.value.split('/').pop();
                    await this.sendMeetingLinkToStudent(meetingLinkInput.value, meetingId, this.currentStudentId);
                    document.getElementById('meetingLinkModal')?.remove();
                } else {
                    this.showNotification('Please enter a meeting link first', 'error');
                }
            });
        }
    }

    copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).catch(() => {
                this.fallbackCopyToClipboard(text);
            });
        } else {
            this.fallbackCopyToClipboard(text);
        }
    }

    fallbackCopyToClipboard(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
        
        document.body.removeChild(textArea);
    }

    // Load notifications
    async loadNotifications() {
        try {
            const response = await fetch(`http://localhost:5000/api/auth/notifications/${this.currentUser.id}`);
            const notifications = await response.json();
            
            // Update notification badge
            const notificationBadge = document.getElementById('notificationBadge');
            const mobileNotificationBadge = document.getElementById('mobileNotificationBadge');
            
            const unreadCount = notifications.filter(n => !n.isRead).length;
            
            if (notificationBadge) {
                if (unreadCount > 0) {
                    notificationBadge.textContent = unreadCount;
                    notificationBadge.style.display = 'flex';
                } else {
                    notificationBadge.style.display = 'none';
                }
            }
            
            if (mobileNotificationBadge) {
                if (unreadCount > 0) {
                    mobileNotificationBadge.textContent = unreadCount;
                    mobileNotificationBadge.style.display = 'flex';
                } else {
                    mobileNotificationBadge.style.display = 'none';
                }
            }
            
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    }
}

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    window.patientsPage = new PatientsPage();
    
    // Update user info
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const userNameElement = document.getElementById('userName');
    const mobileUserNameElement = document.getElementById('mobileUserName');
    
    if (userNameElement && currentUser) {
        userNameElement.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    
    if (mobileUserNameElement && currentUser) {
        mobileUserNameElement.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    
    // Handle logout
    const logoutBtn = document.getElementById('logoutBtn');
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }
    
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
        });
    }
    
    // Mobile navigation functionality - handled by mobile-nav.js
    
    // Mobile navigation close functionality - handled by mobile-nav.js
    
    // Mobile navigation overlay functionality - handled by mobile-nav.js
    
    // Load notifications
    loadNotifications();
});

// Load notifications
async function loadNotifications() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return;
        
        const response = await fetch(`http://localhost:5000/api/auth/notifications/${currentUser.id}`);
        const notifications = await response.json();
        
        // Update notification badge
        const notificationBadge = document.getElementById('notificationBadge');
        const mobileNotificationBadge = document.getElementById('mobileNotificationBadge');
        
        const unreadCount = notifications.filter(n => !n.isRead).length;
        
        if (notificationBadge) {
            if (unreadCount > 0) {
                notificationBadge.textContent = unreadCount;
                notificationBadge.style.display = 'flex';
            } else {
                notificationBadge.style.display = 'none';
            }
        }
        
        if (mobileNotificationBadge) {
            if (unreadCount > 0) {
                mobileNotificationBadge.textContent = unreadCount;
                mobileNotificationBadge.style.display = 'flex';
            } else {
                mobileNotificationBadge.style.display = 'none';
            }
        }
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
} 