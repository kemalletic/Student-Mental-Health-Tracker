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
        this.incomingCallPopup = document.getElementById('incomingCallPopup');
        this.incomingCallStudentName = document.getElementById('incomingCallStudentName');
        this.incomingCallMessage = document.getElementById('incomingCallMessage');
        this.acceptCallBtn = document.getElementById('acceptCallBtn');
        this.declineCallBtn = document.getElementById('declineCallBtn');
        this.callTimer = document.getElementById('callTimer');
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser || this.currentUser.role !== 'psychologist') {
            window.location.href = 'login.html';
            return;
        }

        // Set user name in navbar
        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Psychologist';
        this.userName.textContent = fullName;
        this.mobileUserName.textContent = fullName;
        this.welcomeName.textContent = this.currentUser.firstName || 'Psychologist';
    }

    connectToWebSocket() {
        this.socket = io('http://localhost:5000');
        
        this.socket.on('connect', () => {
            console.log('Psychologist WebSocket connected');
            console.log('🔍 Debug - Current user:', this.currentUser);
            
            // Join as psychologist
            const joinData = {
                userId: this.currentUser.id,
                userType: 'psychologist',
                name: `${this.currentUser.firstName} ${this.currentUser.lastName}`
            };
            console.log('🔍 Debug - Joining with data:', joinData);
            this.socket.emit('join', joinData);
        });
        
        this.socket.on('joined', (data) => {
            console.log('Psychologist joined WebSocket:', data);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Psychologist WebSocket disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('WebSocket connection error:', error);
        });

        // Handle incoming call notifications
        this.socket.on('incomingCall', (data) => {
            console.log('🔍 Debug - Received incoming call:', data);
            this.handleIncomingCall(data);
        });

        // Handle call cancellation notifications
        this.socket.on('callCancelled', (data) => {
            this.handleCallCancelled(data);
        });

        // Handle meeting link received notifications
        this.socket.on('meetingLinkReceived', (data) => {
            this.handleMeetingLinkReceived(data);
        });
    }

    setupEventListeners() {
        this.logoutBtn.addEventListener('click', () => this.logout());
        this.mobileLogoutBtn.addEventListener('click', () => this.logout());
        
        // Call functionality
        this.acceptCallBtn.addEventListener('click', () => this.acceptCall());
        this.declineCallBtn.addEventListener('click', () => this.declineCall());
        
        // Clean up when page is unloaded
        window.addEventListener('beforeunload', () => {
            if (this.currentCall) {
                this.declineCall();
            }
        });
    }

    async loadDashboardData() {
        try {
            // Load recent patients, upcoming sessions, etc.
            console.log('Loading dashboard data...');
            // Implementation would go here
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    }

    // Handle incoming call
    handleIncomingCall(data) {
        console.log('🔍 Debug - handleIncomingCall called with:', data);
        const { callData } = data;
        this.currentCall = callData;
        
        console.log('🔍 Debug - callData:', callData);
        console.log('🔍 Debug - incomingCallStudentName element:', this.incomingCallStudentName);
        console.log('🔍 Debug - incomingCallMessage element:', this.incomingCallMessage);
        console.log('🔍 Debug - incomingCallPopup element:', this.incomingCallPopup);
        
        // Update popup content
        if (this.incomingCallStudentName) {
            this.incomingCallStudentName.textContent = callData.studentName;
        }
        if (this.incomingCallMessage) {
            this.incomingCallMessage.textContent = 'Incoming Call';
        }
        
        // Show popup
        this.showIncomingCallPopup();
        
        // Start timer (30 seconds)
        this.startCallTimer();
    }

    // Show incoming call popup
    showIncomingCallPopup() {
        console.log('🔍 Debug - showIncomingCallPopup called');
        console.log('🔍 Debug - incomingCallPopup element:', this.incomingCallPopup);
        if (this.incomingCallPopup) {
            this.incomingCallPopup.style.display = 'flex';
            console.log('🔍 Debug - Popup display set to flex');
        } else {
            console.error('❌ incomingCallPopup element not found!');
        }
        
        // Play notification sound (if supported)
        this.playNotificationSound();
    }

    // Hide incoming call popup
    hideIncomingCallPopup() {
        this.incomingCallPopup.style.display = 'none';
        this.stopCallTimer();
    }

    // Start call timer
    startCallTimer() {
        let timeLeft = 30;
        this.callTimer.textContent = timeLeft;
        
        this.callTimeout = setInterval(() => {
            timeLeft--;
            this.callTimer.textContent = timeLeft;
            
            if (timeLeft <= 0) {
                this.handleCallTimeout();
            }
        }, 1000);
    }

    // Stop call timer
    stopCallTimer() {
        if (this.callTimeout) {
            clearInterval(this.callTimeout);
            this.callTimeout = null;
        }
    }

    // Handle call timeout
    handleCallTimeout() {
        this.hideIncomingCallPopup();
        this.currentCall = null;
        this.showNotification('Call request timed out', 'info');
    }

    // Accept call
    async acceptCall() {
        if (!this.currentCall) return;

        try {
            console.log('🔍 Debug - Accepting call:', this.currentCall.callId);
            const response = await fetch('http://localhost:5000/api/calls/respond', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                },
                body: JSON.stringify({
                    callId: this.currentCall.callId,
                    response: 'accepted'
                })
            });

            console.log('🔍 Debug - Accept response status:', response.status);
            const data = await response.json();
            console.log('🔍 Debug - Accept response data:', data);
            
            if (data.success) {
                this.hideIncomingCallPopup();
                this.showNotification('Call accepted. Waiting for meeting link from student...', 'success');
                this.currentCall = null;
            } else {
                this.showNotification(data.message || 'Failed to accept call', 'error');
            }
        } catch (error) {
            console.error('Error accepting call:', error);
            this.showNotification('Failed to accept call', 'error');
        }
    }

    // Decline call
    async declineCall() {
        if (!this.currentCall) return;

        try {
            console.log('🔍 Debug - Declining call:', this.currentCall.callId);
            const response = await fetch('http://localhost:5000/api/calls/respond', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                },
                body: JSON.stringify({
                    callId: this.currentCall.callId,
                    response: 'declined'
                })
            });

            console.log('🔍 Debug - Decline response status:', response.status);
            const data = await response.json();
            console.log('🔍 Debug - Decline response data:', data);
            
            if (data.success) {
                this.hideIncomingCallPopup();
                this.showNotification('Call declined', 'info');
                this.currentCall = null;
            } else {
                this.showNotification(data.message || 'Failed to decline call', 'error');
            }
        } catch (error) {
            console.error('Error declining call:', error);
            this.showNotification('Failed to decline call', 'error');
        }
    }

    // Handle call cancelled by student
    handleCallCancelled(data) {
        if (this.currentCall && this.currentCall.callId === data.callData.callId) {
            this.hideIncomingCallPopup();
            this.currentCall = null;
            this.showNotification(`${data.callData.studentName} cancelled the call`, 'info');
        }
    }

    // Handle meeting link received
    handleMeetingLinkReceived(data) {
        console.log('🔍 Debug - Received meeting link:', data);
        const { meetingData } = data;
        
        // Show meeting link popup
        this.showMeetingLinkPopup(meetingData);
    }

    // Show meeting link popup
    showMeetingLinkPopup(meetingData) {
        const { meetingLink, studentName } = meetingData;
        
        // Create meeting link popup
        const popup = document.createElement('div');
        popup.className = 'meeting-link-popup';
        popup.innerHTML = `
            <div class="meeting-link-popup-content">
                <div class="meeting-link-popup-header">
                    <div class="meeting-link-popup-icon">
                        <i class="fas fa-video fa-2x"></i>
                    </div>
                    <div class="meeting-link-popup-info">
                        <h3>Meeting Link Received</h3>
                        <p>${studentName} has shared a meeting link with you</p>
                    </div>
                </div>
                <div class="meeting-link-popup-actions">
                    <button id="joinMeetingFromLink" class="meeting-link-btn join">
                        <i class="fas fa-video"></i>
                        Join Meeting
                    </button>
                    <button id="copyMeetingLink" class="meeting-link-btn copy">
                        <i class="fas fa-copy"></i>
                        Copy Link
                    </button>
                    <button id="closeMeetingLinkPopup" class="meeting-link-btn close">
                        <i class="fas fa-times"></i>
                        Close
                    </button>
                </div>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(popup);
        
        // Add event listeners
        document.getElementById('joinMeetingFromLink').addEventListener('click', () => {
            console.log('🔍 Debug - Psychologist join meeting clicked, opening:', meetingLink);
            // Open Google Meet (will create new meeting if it's the /new link)
            const newWindow = window.open(meetingLink, '_blank');
            if (newWindow) {
                newWindow.focus();
                console.log('🔍 Debug - Google Meet window opened successfully');
                this.showNotification('Google Meet opened! You can now join the meeting.', 'success');
                this.closeMeetingLinkPopup(popup);
            } else {
                console.error('❌ Failed to open meeting window - popup blocked?');
                this.showNotification('Please allow popups to join the meeting', 'warning');
            }
        });
        
        document.getElementById('copyMeetingLink').addEventListener('click', () => {
            this.copyToClipboard(meetingLink);
        });
        
        document.getElementById('closeMeetingLinkPopup').addEventListener('click', () => {
            this.closeMeetingLinkPopup(popup);
        });
        
        // Auto-close after 30 seconds
        setTimeout(() => {
            if (popup.parentNode) {
                this.closeMeetingLinkPopup(popup);
            }
        }, 30000);
    }

    // Close meeting link popup
    closeMeetingLinkPopup(popup) {
        if (popup && popup.parentNode) {
            popup.parentNode.removeChild(popup);
        }
    }

    // Copy to clipboard
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('Link copied to clipboard!', 'success');
        }).catch(() => {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showNotification('Link copied to clipboard!', 'success');
        });
    }

    // Play notification sound
    playNotificationSound() {
        try {
            // Create a simple beep sound
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Could not play notification sound:', error);
        }
    }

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