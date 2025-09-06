class MyPsychologist {
    constructor() {
        this.currentUser = null;
        this.psychologistInfo = null;
        this.socket = null;
        this.statusCheckInterval = null;
        this.currentCall = null;
        this.callTimeout = null;
        this.isLoadingPsychologist = false; // Prevent multiple simultaneous requests
        
        this.initializeElements();
        this.checkAuthentication();
        this.setupEventListeners();
        this.loadPsychologistInfo();
        this.connectToWebSocket();
    }

    initializeElements() {
        this.sendMessageBtn = document.getElementById('sendMessageBtn');
        this.userName = document.getElementById('userName');
        this.logoutBtn = document.getElementById('logoutBtn');
        
        // Call interface elements
        this.callPsychologistBtn = document.getElementById('callPsychologistBtn');
        this.callInterface = document.getElementById('callInterface');
        this.callStatus = document.getElementById('callStatus');
        this.callMessage = document.getElementById('callMessage');
        this.callPsychologistName = document.getElementById('callPsychologistName');
        this.callPsychologistStatus = document.getElementById('callPsychologistStatus');
        this.cancelCallBtn = document.getElementById('cancelCallBtn');
        
        // Call response elements
        this.callResponseModal = document.getElementById('callResponseModal');
        this.responseIcon = document.getElementById('responseIcon');
        this.responseTitle = document.getElementById('responseTitle');
        this.responseMessage = document.getElementById('responseMessage');
        this.joinMeetingBtn = document.getElementById('joinMeetingBtn');
        this.closeResponseBtn = document.getElementById('closeResponseBtn');
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }

        // Set user name in navbar
        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Student';
        this.userName.textContent = fullName;
    }

    async loadPsychologistInfo() {
        // Prevent multiple simultaneous requests
        if (this.isLoadingPsychologist) {
            console.log('Psychologist info request already in progress, skipping...');
            return;
        }
        
        this.isLoadingPsychologist = true;
        
        try {
            console.log('Loading psychologist info for student:', this.currentUser.id);
            
            // Add timeout to the fetch request
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
            
            const response = await fetch(`http://localhost:5000/api/auth/student/psychologist/${this.currentUser.id}`, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Psychologist info received:', data);
            
            if (data.success && data.psychologist) {
                this.psychologistInfo = data.psychologist;
                this.updatePsychologistDisplay();
            } else {
                console.log('No psychologist assigned to this student');
                this.showNoPsychologistState();
                // Stop any status checking since there's no psychologist
                this.stopStatusChecking();
            }
        } catch (error) {
            console.error('Error loading psychologist info:', error);
            if (error.name === 'AbortError') {
                console.log('Request timed out');
                this.showNotification('Request timed out. Please try again.', 'error');
            } else {
                this.showNotification('Failed to load psychologist information', 'error');
            }
            this.showNoPsychologistState();
            // Stop any status checking on error
            this.stopStatusChecking();
        } finally {
            this.isLoadingPsychologist = false;
        }
    }

    updatePsychologistDisplay() {
        const psychologistInfo = document.getElementById('psychologistInfo');
        const noPsychologistState = document.getElementById('noPsychologistState');
        const loadingState = document.getElementById('loadingState');
        
        if (psychologistInfo && this.psychologistInfo) {
            // Update psychologist information using correct IDs
            const nameElement = document.getElementById('psychologistName');
            const emailElement = document.getElementById('psychologistEmail');
            const statusElement = document.getElementById('psychologistStatus');
            const titleElement = document.getElementById('psychologistTitle');
            const phoneElement = document.getElementById('psychologistPhone');
            const specializationElement = document.getElementById('psychologistSpecialization');
            const experienceElement = document.getElementById('psychologistExperience');
            const licenseElement = document.getElementById('psychologistLicense');
            
            if (nameElement) {
                nameElement.textContent = `Dr. ${this.psychologistInfo.firstName} ${this.psychologistInfo.lastName}`;
            }
            
            if (emailElement) {
                emailElement.textContent = this.psychologistInfo.email;
            }
            
            if (statusElement) {
                statusElement.textContent = this.psychologistInfo.status || 'Available';
                statusElement.className = `status-badge ${this.psychologistInfo.status || 'available'}`;
            }
            
            if (titleElement) {
                titleElement.textContent = this.psychologistInfo.specialization || 'Licensed Psychologist';
            }
            
            if (phoneElement) {
                phoneElement.textContent = this.psychologistInfo.phone || 'Contact via email';
            }
            
            if (specializationElement) {
                specializationElement.textContent = this.psychologistInfo.specialization || 'General Psychology';
            }
            
            if (experienceElement) {
                experienceElement.textContent = this.psychologistInfo.experience || '5+ years';
            }
            
            if (licenseElement) {
                licenseElement.textContent = this.psychologistInfo.license || 'Licensed Professional';
            }
            
            // Hide loading state and no psychologist state, show psychologist info
            if (loadingState) loadingState.style.display = 'none';
            if (noPsychologistState) noPsychologistState.style.display = 'none';
            psychologistInfo.style.display = 'block';
            
            // Start checking psychologist status
            this.startStatusChecking();
        }
    }

    showNoPsychologistState() {
        const psychologistInfo = document.getElementById('psychologistInfo');
        const noPsychologistState = document.getElementById('noPsychologistState');
        const loadingState = document.getElementById('loadingState');
        
        if (loadingState) loadingState.style.display = 'none';
        if (psychologistInfo) psychologistInfo.style.display = 'none';
        if (noPsychologistState) noPsychologistState.style.display = 'block';
    }

    connectToWebSocket() {
        this.socket = io('http://localhost:5000');
        
        this.socket.on('connect', () => {
            console.log('Student WebSocket connected');
            
            // Join as student
            this.socket.emit('join', {
                userId: this.currentUser.id,
                userType: 'student',
                name: `${this.currentUser.firstName} ${this.currentUser.lastName}`
            });
        });
        
        this.socket.on('joined', (data) => {
            console.log('Student joined WebSocket:', data);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Student WebSocket disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('WebSocket connection error:', error);
        });

        // Handle call response from psychologist
        this.socket.on('callResponse', (data) => {
            this.handleCallResponse(data);
        });

        // Handle incoming call from psychologist
        this.socket.on('incomingCallFromPsychologist', (data) => {
            this.handleIncomingCallFromPsychologist(data);
        });

        // Handle call response from student (for bidirectional calls)
        this.socket.on('callResponseFromStudent', (data) => {
            this.handleCallResponseFromStudent(data);
        });

        // Handle meeting link received from psychologist
        this.socket.on('meetingLinkReceived', (data) => {
            console.log('🔍 Debug - Meeting link received from psychologist:', data);
            this.handleMeetingLinkReceived(data);
        });
    }

    updatePsychologistStatus(status) {
        const statusElement = document.getElementById('psychologistStatus');
        if (statusElement) {
            statusElement.textContent = status;
            statusElement.className = `status-badge ${status.toLowerCase()}`;
        }
        
        console.log('Updated psychologist status to:', status);
    }

    async checkPsychologistStatus() {
        if (!this.psychologistInfo) {
            console.log('No psychologist info available, stopping status checking');
            this.stopStatusChecking();
            return;
        }
        
        try {
            const response = await fetch(`http://localhost:5000/api/auth/psychologist/status/${this.psychologistInfo.id}`);
            const data = await response.json();
            
            if (data.success) {
                this.updatePsychologistStatus(data.status);
            }
        } catch (error) {
            console.error('Error checking psychologist status:', error);
            this.updatePsychologistStatus('offline');
        }
    }

    startStatusChecking() {
        // Only start status checking if there's a psychologist assigned
        if (!this.psychologistInfo) {
            console.log('No psychologist assigned, skipping status checking');
            return;
        }
        
        // Check status immediately
        this.checkPsychologistStatus();
        
        // Then check every 30 seconds
        this.statusCheckInterval = setInterval(() => {
            this.checkPsychologistStatus();
        }, 30000);
        
        console.log('Started psychologist status checking');
    }

    stopStatusChecking() {
        if (this.statusCheckInterval) {
            clearInterval(this.statusCheckInterval);
            this.statusCheckInterval = null;
            console.log('Stopped periodic status checking');
        }
    }

    setupEventListeners() {
        this.sendMessageBtn.addEventListener('click', () => this.openChatWithPsychologist());
        this.logoutBtn.addEventListener('click', () => this.logout());
        
        // Call functionality
        this.callPsychologistBtn.addEventListener('click', () => this.initiateCall());
        this.cancelCallBtn.addEventListener('click', () => this.cancelCall());
        this.joinMeetingBtn.addEventListener('click', () => this.joinMeeting());
        this.closeResponseBtn.addEventListener('click', () => this.closeResponseModal());
        
        // Clean up when page is unloaded
        window.addEventListener('beforeunload', () => {
            this.stopStatusChecking();
            if (this.currentCall) {
                this.cancelCall();
            }
        });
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

    playNotificationSound() {
        try {
            // Create audio context for notification sound
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create a simple beep sound
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            // Configure the beep
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // 800Hz frequency
            oscillator.type = 'sine';
            
            // Set volume envelope
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            // Play the sound
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
            
            // Play a second beep after a short delay
            setTimeout(() => {
                const oscillator2 = audioContext.createOscillator();
                const gainNode2 = audioContext.createGain();
                
                oscillator2.connect(gainNode2);
                gainNode2.connect(audioContext.destination);
                
                oscillator2.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator2.type = 'sine';
                
                gainNode2.gain.setValueAtTime(0, audioContext.currentTime);
                gainNode2.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
                gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                
                oscillator2.start(audioContext.currentTime);
                oscillator2.stop(audioContext.currentTime + 0.3);
            }, 400);
            
        } catch (error) {
            console.log('Could not play notification sound:', error);
            // Fallback: try to play a simple beep using Web Audio API
            try {
                const audio = new Audio();
                audio.src = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBS13yO/eizEIHWq+8+OWT';
                audio.play().catch(() => {
                    console.log('Audio playback not supported');
                });
            } catch (fallbackError) {
                console.log('Fallback audio also failed:', fallbackError);
            }
        }
    }

    logout() {
        // Stop status checking
        this.stopStatusChecking();
        
        // Clear user data
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
    }

    // Open chat with psychologist
    openChatWithPsychologist() {
        if (!this.psychologistInfo) {
            this.showNotification('No psychologist assigned', 'error');
            return;
        }
        
        // Navigate to chat page
        window.location.href = 'chat.html';
    }

    // Initiate call to psychologist
    async initiateCall() {
        if (!this.psychologistInfo) {
            this.showNotification('No psychologist assigned', 'error');
            return;
        }

        if (this.currentCall) {
            this.showNotification('You already have an active call', 'error');
            return;
        }

        try {
            // Debug logging
            console.log('🔍 Debug - Current user:', this.currentUser);
            console.log('🔍 Debug - Psychologist info:', this.psychologistInfo);
            
            if (!this.currentUser) {
                console.error('❌ Current user is null!');
                this.showNotification('User not logged in', 'error');
                return;
            }
            
            if (!this.psychologistInfo) {
                console.error('❌ Psychologist info is null!');
                this.showNotification('No psychologist assigned', 'error');
                return;
            }

            // Show call interface
            this.showCallInterface();

            // Create token using browser's btoa function
            const token = btoa(JSON.stringify(this.currentUser));
            console.log('🔍 Debug - Token created:', token);

            // Make API call to initiate call
            const response = await fetch('http://localhost:5000/api/calls/initiate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    psychologistId: this.psychologistInfo.id
                })
            });

            console.log('🔍 Debug - Response status:', response.status);
            const data = await response.json();
            console.log('🔍 Debug - Response data:', data);

            if (data.success) {
                this.currentCall = data.callRequest;
                this.showNotification('Call request sent', 'success');
                
                // Set timeout for call (30 seconds)
                this.callTimeout = setTimeout(() => {
                    this.handleCallTimeout();
                }, 30000);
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

    // Show call interface
    showCallInterface() {
        if (this.psychologistInfo) {
            this.callPsychologistName.textContent = `Dr. ${this.psychologistInfo.firstName} ${this.psychologistInfo.lastName}`;
            this.callPsychologistStatus.textContent = 'Connecting...';
        }
        this.callInterface.style.display = 'flex';
    }

    // Hide call interface
    hideCallInterface() {
        this.callInterface.style.display = 'none';
    }

    // Cancel call
    async cancelCall() {
        if (!this.currentCall) return;

        try {
            const response = await fetch('http://localhost:5000/api/calls/cancel', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${btoa(JSON.stringify(this.currentUser))}`
                },
                body: JSON.stringify({
                    callId: this.currentCall.callId
                })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showNotification('Call cancelled', 'info');
            }
        } catch (error) {
            console.error('Error cancelling call:', error);
        } finally {
            this.cleanupCall();
        }
    }

    // Handle call response from psychologist
    handleCallResponse(data) {
        this.cleanupCall();
        
        const { response, psychologistName } = data.responseData;
        
        console.log('🔍 Debug - Call response details:', { response, psychologistName });
        
        if (response === 'accepted') {
            this.showCallAccepted(psychologistName);
        } else {
            this.showCallDeclined(psychologistName);
        }
    }

    // Handle incoming call from psychologist
    handleIncomingCallFromPsychologist(data) {
        const { callData } = data;
        console.log('🔍 Debug - Incoming call from psychologist:', callData);
        console.log('🔍 Debug - Call ID:', callData?.callId);
        console.log('🔍 Debug - Psychologist Name:', callData?.psychologistName);
        
        // Show incoming call popup
        this.showIncomingCallPopup(callData);
    }

    // Handle call response from student (for bidirectional calls)
    handleCallResponseFromStudent(data) {
        // This is handled on the psychologist side, but we can add logging here
        console.log('🔍 Debug - Call response from student:', data);
    }

    // Handle meeting link received from psychologist
    handleMeetingLinkReceived(data) {
        console.log('🔍 Debug - handleMeetingLinkReceived called with:', data);
        const { meetingData } = data;
        
        if (meetingData && meetingData.meetingLink) {
            console.log('🔍 Debug - Meeting link:', meetingData.meetingLink);
            console.log('🔍 Debug - Psychologist name:', meetingData.psychologistName);
            
            // Show meeting link popup
            this.showMeetingLinkPopup(meetingData);
        } else {
            console.error('❌ Invalid meeting data received:', meetingData);
        }
    }

    // Show incoming call popup
    showIncomingCallPopup(callData) {
        console.log('🔍 Debug - showIncomingCallPopup called with:', callData);
        const { callId, psychologistName } = callData;
        
        // Create incoming call popup if it doesn't exist
        let popup = document.getElementById('incomingCallPopup');
        if (!popup) {
            console.log('🔍 Debug - Creating new incoming call popup');
            popup = this.createIncomingCallPopup();
        } else {
            console.log('🔍 Debug - Using existing incoming call popup');
        }
        
        // Update popup content
        const psychologistNameElement = popup.querySelector('.psychologist-name');
        if (psychologistNameElement) {
            psychologistNameElement.textContent = psychologistName;
            console.log('🔍 Debug - Updated psychologist name to:', psychologistName);
        } else {
            console.log('🔍 Debug - Could not find psychologist name element');
        }
        
        // Show popup
        popup.style.display = 'flex';
        console.log('🔍 Debug - Popup display set to flex');
        
        // Play notification sound
        this.playNotificationSound();
        
        // Set up accept/decline handlers
        this.setupIncomingCallHandlers(callId);
        
        // Auto-timeout after 30 seconds
        setTimeout(() => {
            if (popup.style.display !== 'none') {
                console.log('🔍 Debug - Call timed out, hiding popup');
                this.hideIncomingCallPopup();
                this.respondToCall(callId, 'declined');
            }
        }, 30000);
    }

    // Create incoming call popup
    createIncomingCallPopup() {
        console.log('🔍 Debug - createIncomingCallPopup called');
        const popup = document.createElement('div');
        popup.id = 'incomingCallPopup';
        popup.className = 'incoming-call-popup';
        popup.innerHTML = `
            <div class="call-popup-content">
                <div class="call-popup-header">
                    <h3>Incoming Call</h3>
                </div>
                <div class="call-popup-body">
                    <div class="call-avatar">
                        <i class="fas fa-user-md"></i>
                    </div>
                    <div class="call-info">
                        <h4 class="psychologist-name">Dr. Psychologist</h4>
                        <p>is calling you...</p>
                    </div>
                </div>
                <div class="call-popup-actions">
                    <button class="call-btn accept" id="acceptCallBtn">
                        <i class="fas fa-phone"></i>
                        Accept
                    </button>
                    <button class="call-btn decline" id="declineCallBtn">
                        <i class="fas fa-phone-slash"></i>
                        Decline
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(popup);
        console.log('🔍 Debug - Popup added to document body');
        return popup;
    }

    // Setup incoming call handlers
    setupIncomingCallHandlers(callId) {
        console.log('🔍 Debug - setupIncomingCallHandlers called with callId:', callId);
        const acceptBtn = document.getElementById('acceptCallBtn');
        const declineBtn = document.getElementById('declineCallBtn');
        
        console.log('🔍 Debug - Accept button found:', !!acceptBtn);
        console.log('🔍 Debug - Decline button found:', !!declineBtn);
        
        if (acceptBtn) {
            acceptBtn.onclick = () => {
                console.log('🔍 Debug - Accept button clicked');
                this.hideIncomingCallPopup();
                this.respondToCall(callId, 'accepted');
            };
        }
        
        if (declineBtn) {
            declineBtn.onclick = () => {
                console.log('🔍 Debug - Decline button clicked');
                this.hideIncomingCallPopup();
                this.respondToCall(callId, 'declined');
            };
        }
    }

    // Hide incoming call popup
    hideIncomingCallPopup() {
        const popup = document.getElementById('incomingCallPopup');
        if (popup) {
            popup.style.display = 'none';
        }
    }

    // Respond to call from psychologist
    async respondToCall(callId, response) {
        console.log('🔍 Debug - respondToCall called with callId:', callId, 'response:', response);
        try {
            const token = btoa(JSON.stringify(this.currentUser));
            console.log('🔍 Debug - Token created for API call');
            
            const responseData = await fetch('http://localhost:5000/api/calls/respond-to-psychologist', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    callId: callId,
                    response: response
                })
            });

            console.log('🔍 Debug - API response status:', responseData.status);
            const data = await responseData.json();
            console.log('🔍 Debug - API response data:', data);
            
            if (data.success) {
                if (response === 'accepted') {
                    this.showNotification('Call accepted', 'success');
                    console.log('🔍 Debug - Call accepted notification shown');
                    // The psychologist will send the meeting link
                } else {
                    this.showCallDeclinedPopup();
                    console.log('🔍 Debug - Call declined popup shown');
                }
            } else {
                this.showNotification(data.message || 'Failed to respond to call', 'error');
                console.log('🔍 Debug - API call failed:', data.message);
            }
        } catch (error) {
            console.error('Error responding to call:', error);
            this.showNotification('Failed to respond to call', 'error');
        }
    }

    // Show call accepted response
    showCallAccepted(psychologistName) {
        this.responseIcon.className = 'fas fa-check-circle';
        this.responseTitle.textContent = 'Call Accepted!';
        this.responseMessage.textContent = `${psychologistName} has accepted your call. Create a meeting and share the link.`;
        this.joinMeetingBtn.style.display = 'none';
        this.callResponseModal.style.display = 'flex';
        
        // Show meeting link creation interface
        this.showMeetingLinkInterface(psychologistName);
    }

    // Show call declined response
    showCallDeclined(psychologistName) {
        this.responseIcon.className = 'fas fa-times-circle';
        this.responseTitle.textContent = 'Call Declined';
        this.responseMessage.textContent = `${psychologistName} declined your call`;
        this.joinMeetingBtn.style.display = 'none';
        this.callResponseModal.style.display = 'flex';
    }

    // Show call declined popup (red square)
    showCallDeclinedPopup() {
        // Add CSS styles if not already present
        this.addCallDeclinedStyles();
        
        // Create call declined popup
        const popup = document.createElement('div');
        popup.className = 'call-declined-popup';
        popup.innerHTML = `
            <button class="close-btn" onclick="this.parentElement.remove()">&times;</button>
            <div class="declined-icon">
                <i class="fas fa-phone-slash"></i>
            </div>
            <h3>Call Declined</h3>
            <p>You have declined the call from your psychologist</p>
        `;
        
        // Add to page
        document.body.appendChild(popup);
        
        // Auto-close after 3 seconds
        setTimeout(() => {
            if (popup.parentNode) {
                popup.remove();
            }
        }, 3000);
    }

    // Add call declined popup styles
    addCallDeclinedStyles() {
        if (document.getElementById('callDeclinedStyles')) {
            return;
        }

        const styles = `
            <style id="callDeclinedStyles">
                /* Call Declined Popup Styles */
                .call-declined-popup {
                    position: fixed;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    background: #e53e3e;
                    color: white;
                    padding: 2rem;
                    border-radius: 8px;
                    box-shadow: 0 10px 30px rgba(229, 62, 62, 0.4);
                    z-index: 10002;
                    text-align: center;
                    min-width: 300px;
                    animation: callDeclinedSlideIn 0.3s ease-out;
                }

                @keyframes callDeclinedSlideIn {
                    from {
                        opacity: 0;
                        transform: translate(-50%, -50%) scale(0.8);
                    }
                    to {
                        opacity: 1;
                        transform: translate(-50%, -50%) scale(1);
                    }
                }

                .call-declined-popup .declined-icon {
                    font-size: 3rem;
                    margin-bottom: 1rem;
                    color: white;
                }

                .call-declined-popup h3 {
                    margin: 0 0 0.5rem 0;
                    font-size: 1.5rem;
                    font-weight: 700;
                }

                .call-declined-popup p {
                    margin: 0;
                    font-size: 1rem;
                    opacity: 0.9;
                }

                .call-declined-popup .close-btn {
                    position: absolute;
                    top: 0.5rem;
                    right: 0.5rem;
                    background: none;
                    border: none;
                    color: white;
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.25rem;
                    border-radius: 4px;
                    transition: background-color 0.2s ease;
                }

                .call-declined-popup .close-btn:hover {
                    background-color: rgba(255, 255, 255, 0.2);
                }
            </style>
        `;

        document.head.insertAdjacentHTML('beforeend', styles);
    }

    // Handle call timeout
    handleCallTimeout() {
        this.cleanupCall();
        this.responseIcon.className = 'fas fa-clock';
        this.responseTitle.textContent = 'Call Timeout';
        this.responseMessage.textContent = 'Your psychologist did not respond to the call';
        this.joinMeetingBtn.style.display = 'none';
        this.callResponseModal.style.display = 'flex';
    }

    // Show meeting link interface for student to send link
    showMeetingLinkInterface(psychologistName) {
        try {
            console.log('🔍 Debug - Showing meeting link interface for:', psychologistName);
            
            // Create meeting link interface
            const linkContainer = document.createElement('div');
            linkContainer.className = 'meeting-link-interface';
            linkContainer.innerHTML = `
                <div class="meeting-link-section">
                    <h4>Share Your Meeting Link</h4>
                    <p>Enter your Google Meet link to share with ${psychologistName}</p>
                    
                    <div class="meeting-link-input-section">
                        <div class="input-group">
                            <input type="text" id="meetingLinkInput" placeholder="https://meet.google.com/your-meeting-id" class="meeting-link-input">
                        </div>
                        <p class="input-help">Paste your Google Meet link above</p>
                        <div class="meeting-actions">
                            <button id="openGoogleMeetBtn" class="btn-action open">
                                <i class="fas fa-video"></i> Open Google Meet
                            </button>
                            <button id="sendLinkBtn" class="btn-action send">
                                <i class="fas fa-paper-plane"></i> Send Link to Psychologist
                            </button>
                            <button id="copyLinkBtn" class="btn-action copy">
                                <i class="fas fa-copy"></i> Copy Link
                            </button>
                            <button id="closeMeetingInterfaceBtn" class="btn-action close">
                                <i class="fas fa-times"></i> Close
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // Add the interface to the modal
            const modalContent = this.callResponseModal.querySelector('.call-response-content');
            if (modalContent) {
                // Remove any existing meeting link interface
                const existingInterface = modalContent.querySelector('.meeting-link-interface');
                if (existingInterface) {
                    existingInterface.remove();
                }
                
                // Hide the original response actions
                const existingActions = modalContent.querySelector('.response-actions');
                if (existingActions) {
                    existingActions.style.display = 'none';
                }
                
                // Add the new interface
                modalContent.appendChild(linkContainer);
                
                // Add event listeners
                this.addMeetingLinkInterfaceEventListeners(psychologistName);
                
                console.log('🔍 Debug - Meeting link interface created successfully');
            } else {
                console.error('❌ Modal content not found!');
            }
            
        } catch (error) {
            console.error('❌ Error creating meeting link interface:', error);
            this.showNotification('Error creating meeting interface. Please try again.', 'error');
        }
    }

    // Add event listeners for the meeting link interface
    addMeetingLinkInterfaceEventListeners(psychologistName) {
        console.log('🔍 Debug - Adding event listeners for meeting link interface');
        
        const openMeetBtn = document.getElementById('openGoogleMeetBtn');
        const sendBtn = document.getElementById('sendLinkBtn');
        const copyBtn = document.getElementById('copyLinkBtn');
        const closeBtn = document.getElementById('closeMeetingInterfaceBtn');
        const input = document.getElementById('meetingLinkInput');
        
        // Enable/disable buttons based on input
        if (input) {
            input.addEventListener('input', () => {
                const hasLink = input.value.trim().length > 0;
                sendBtn.disabled = !hasLink;
                copyBtn.disabled = !hasLink;
            });
        }
        
        // Open Google Meet
        if (openMeetBtn) {
            openMeetBtn.addEventListener('click', () => {
                const meetingLink = input.value || 'https://meet.google.com/new';
                const newWindow = window.open(meetingLink, '_blank');
                if (newWindow) {
                    newWindow.focus();
                    this.showNotification('Google Meet opened!', 'success');
                } else {
                    this.showNotification('Please allow popups to open Google Meet', 'warning');
                }
            });
        }
        
        // Send link to psychologist
        if (sendBtn) {
            sendBtn.addEventListener('click', async () => {
                const meetingLink = input.value.trim();
                if (!meetingLink) {
                    this.showNotification('Please enter a meeting link first!', 'warning');
                    return;
                }
                
                // Basic validation for Google Meet link
                if (!meetingLink.includes('meet.google.com')) {
                    this.showNotification('Please enter a valid Google Meet link!', 'warning');
                    return;
                }
                
                const meetingId = meetingLink.split('/').pop();
                console.log('🔍 Debug - Sending meeting link:', meetingLink);
                
                try {
                    await this.sendMeetingLinkToPsychologist(meetingLink, meetingId);
                    this.showNotification('Meeting link sent to psychologist!', 'success');
                } catch (error) {
                    console.error('❌ Error sending meeting link:', error);
                    this.showNotification('Failed to send meeting link. Please try again.', 'error');
                }
            });
        }
        
        // Copy link
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const meetingLink = input.value;
                if (meetingLink) {
                    this.copyToClipboard(meetingLink);
                } else {
                    this.showNotification('No meeting link to copy!', 'warning');
                }
            });
        }
        
        // Close meeting interface
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.callResponseModal.style.display = 'none';
            });
        }
    }

    // Automatically open Google Meet and create interface
    async autoOpenGoogleMeetAndCreateInterface(psychologistName) {
        try {
            console.log('🔍 Debug - Auto opening Google Meet for:', psychologistName);
            
            // Generate a valid meeting link immediately
            const meetingId = this.generateMeetingId();
            const validMeetingLink = `https://meet.google.com/${meetingId}`;
            
            console.log('🔍 Debug - Generated valid meeting link:', validMeetingLink);
            
            // Automatically open Google Meet in new tab
            const newWindow = window.open(validMeetingLink, '_blank');
            if (newWindow) {
                newWindow.focus();
                console.log('🔍 Debug - Google Meet opened successfully');
                
                // Automatically send the meeting link to psychologist
                await this.sendMeetingLinkToPsychologist(validMeetingLink, meetingId);
                
                // Update UI message
                this.responseMessage.textContent = `Google Meet opened and meeting link sent to ${psychologistName}! You can both join now.`;
                
                // Create the meeting interface with the valid link
                this.createMeetingInterface(validMeetingLink, meetingId, psychologistName);
                
                // Show success notification
                this.showNotification('Google Meet opened and link sent to psychologist!', 'success');
            } else {
                console.error('❌ Failed to open Google Meet - popup blocked?');
                this.responseMessage.textContent = `Failed to open Google Meet. Please allow popups and try again.`;
                this.showNotification('Please allow popups to open Google Meet', 'warning');
            }
            
        } catch (error) {
            console.error('❌ Error auto opening Google Meet:', error);
            this.showNotification('Error opening Google Meet. Please try again.', 'error');
        }
    }

    // Create and display valid meeting link automatically
    async createAndDisplayValidMeetingLink(psychologistName) {
        try {
            console.log('🔍 Debug - Creating and displaying valid meeting link for:', psychologistName);
            
            // Use Google Meet's instant meeting creation
            const meetingLink = 'https://meet.google.com/new';
            const meetingId = 'instant-meeting';
            
            console.log('🔍 Debug - Using Google Meet instant meeting:', meetingLink);
            
            // Create the meeting interface with instant meeting link
            this.createMeetingInterface(meetingLink, meetingId, psychologistName);
            
        } catch (error) {
            console.error('❌ Error creating valid meeting link:', error);
            this.showNotification('Error creating meeting room. Please try again.', 'error');
        }
    }

    // Create a valid meeting link and send it to psychologist
    async createValidMeetingLink(psychologistName) {
        try {
            console.log('🔍 Debug - Creating valid meeting link for psychologist:', psychologistName);
            
            // Generate a unique meeting ID in Google Meet format
            const meetingId = this.generateMeetingId();
            const validMeetingLink = `https://meet.google.com/${meetingId}`;
            
            console.log('🔍 Debug - Generated valid meeting link:', validMeetingLink);
            
            // Update the input field with the valid link
            const input = document.getElementById('meetingLinkInput');
            if (input) {
                input.value = validMeetingLink;
                console.log('🔍 Debug - Updated input field with valid link');
            }
            
            // Automatically send the valid link to the psychologist
            await this.sendMeetingLinkToPsychologist(validMeetingLink, meetingId);
            
            // Update the UI to show success
            this.responseMessage.textContent = `Valid meeting room created! Link sent to ${psychologistName}. You can both join now.`;
            
            // Show success notification
            this.showNotification('Meeting room created and link sent to psychologist!', 'success');
            
        } catch (error) {
            console.error('❌ Error creating valid meeting link:', error);
            this.showNotification('Error creating meeting room. Please try again.', 'error');
        }
    }

    // Automatically open Google Meet for student
    openGoogleMeetForStudent(psychologistName, meetingLink = null) {
        try {
            console.log('🔍 Debug - Automatically opening Google Meet for student');
            
            // Use the meeting link from the backend, or fallback to instant meeting
            const finalMeetingLink = meetingLink || 'https://meet.google.com/new';
            
            console.log('🔍 Debug - Opening Google Meet:', finalMeetingLink);
            
            // Open Google Meet in a new tab
            const newWindow = window.open(finalMeetingLink, '_blank');
            if (newWindow) {
                newWindow.focus();
                console.log('🔍 Debug - Google Meet opened successfully for student');
                
                // Update the UI to show success
                this.responseMessage.textContent = `Google Meet opened! You and ${psychologistName} can now join the meeting.`;
                
                // Show a success notification
                this.showNotification('Google Meet opened! You can now start your video call.', 'success');
            } else {
                console.error('❌ Failed to open Google Meet - popup blocked?');
                this.responseMessage.textContent = `Failed to open Google Meet. Please allow popups and try again.`;
                this.showNotification('Please allow popups to open Google Meet', 'warning');
            }
            
        } catch (error) {
            console.error('❌ Error opening Google Meet for student:', error);
            this.responseMessage.textContent = 'Error opening Google Meet. Please try again.';
            this.showNotification('Error opening Google Meet', 'error');
        }
    }

    // Create meeting interface with valid link
    createMeetingInterface(meetingLink, meetingId, psychologistName) {
        try {
            console.log('🔍 Debug - Creating meeting interface with link:', meetingLink);
            
            // Create a container for the meeting link
            const linkContainer = document.createElement('div');
            linkContainer.className = 'meeting-link-container';
            linkContainer.innerHTML = `
                <div class="meeting-link-display">
                    <input type="text" id="meetingLinkInput" placeholder="Paste the meeting link from Google Meet here..." class="meeting-link-input">
                    <button id="copyLinkBtn" class="copy-link-btn">
                        <i class="fas fa-copy"></i> Copy
                    </button>
                </div>
                <div class="meeting-actions">
                    <button id="sendLinkBtn" class="meeting-action-btn send">
                        <i class="fas fa-paper-plane"></i> Send Link to Psychologist
                    </button>
                </div>
            `;
            
            // Add the container to the modal
            const modalContent = this.callResponseModal.querySelector('.call-response-content');
            console.log('🔍 Debug - Modal content element:', modalContent);
            if (modalContent) {
                const existingActions = modalContent.querySelector('.response-actions');
                if (existingActions) {
                    existingActions.style.display = 'none';
                }
                modalContent.appendChild(linkContainer);
                console.log('🔍 Debug - Link container appended to modal');
            } else {
                console.error('❌ Modal content not found!');
                throw new Error('Modal content element not found');
            }
            
            // Add event listeners
            console.log('🔍 Debug - About to add event listeners');
            this.addMeetingInterfaceEventListeners(meetingLink, meetingId, psychologistName);
            
            // Google Meet opens automatically, no button testing needed
            
            console.log('🔍 Debug - Successfully created meeting interface');
            
        } catch (error) {
            console.error('❌ Error creating meeting interface:', error);
            this.showNotification('Error creating meeting interface. Please try again.', 'error');
        }
    }

    // Add event listeners for the meeting interface
    addMeetingInterfaceEventListeners(meetingLink, meetingId, psychologistName) {
        console.log('🔍 Debug - Adding event listeners for meeting interface');
        console.log('🔍 Debug - Meeting link:', meetingLink);
        
        // Copy button
        const copyBtn = document.getElementById('copyLinkBtn');
        console.log('🔍 Debug - Copy button element:', copyBtn);
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const input = document.getElementById('meetingLinkInput');
                const linkToCopy = input.value || meetingLink;
                this.copyToClipboard(linkToCopy);
            });
        }
        
        // No join meeting button needed - Google Meet opens automatically
        
        // Send link button
        const sendBtn = document.getElementById('sendLinkBtn');
        if (sendBtn) {
            sendBtn.addEventListener('click', async () => {
                const input = document.getElementById('meetingLinkInput');
                const linkToSend = input.value.trim();
                
                if (!linkToSend) {
                    this.showNotification('Please paste the meeting link from Google Meet first!', 'warning');
                    return;
                }
                
                console.log('🔍 Debug - Send link clicked, sending:', linkToSend);
                try {
                    await this.sendMeetingLinkToPsychologist(linkToSend, 'manual-meeting');
                    this.showNotification('Meeting link sent to psychologist! They can now join the meeting.', 'success');
                } catch (error) {
                    console.error('❌ Error sending meeting link:', error);
                    this.showNotification('Failed to send meeting link. Please try again.', 'error');
                }
            });
        }
    }

    // Create Google Meet room (kept for backward compatibility)
    async createGoogleMeetRoom(psychologistName) {
        try {
            console.log('🔍 Debug - Starting to create Google Meet room');
            console.log('🔍 Debug - Psychologist name:', psychologistName);
            console.log('🔍 Debug - Response modal element:', this.callResponseModal);
            
            // Use Google Meet's instant meeting creation
            const meetingLink = 'https://meet.google.com/new';
            const meetingId = 'instant-meeting';
            
            console.log('🔍 Debug - Using Google Meet instant meeting:', meetingLink);
            
            // Update the UI to show the meeting link
            this.responseMessage.textContent = `Click "Create & Join Meeting" to create a room and automatically send the link to ${psychologistName}:`;
            
            // Create a container for the meeting link
            const linkContainer = document.createElement('div');
            linkContainer.className = 'meeting-link-container';
            linkContainer.innerHTML = `
                <div class="meeting-link-display">
                    <input type="text" id="meetingLinkInput" placeholder="Meeting link will appear here after creation..." class="meeting-link-input" readonly>
                    <button id="copyLinkBtn" class="copy-link-btn">
                        <i class="fas fa-copy"></i> Copy
                    </button>
                </div>
                <div class="meeting-actions">
                    <button id="joinMeetingBtn" class="meeting-action-btn join">
                        <i class="fas fa-video"></i> Create & Join Meeting
                    </button>
                    <button id="testLinkBtn" class="meeting-action-btn test">
                        <i class="fas fa-external-link-alt"></i> Test Link
                    </button>
                    <button id="sendLinkBtn" class="meeting-action-btn send" disabled>
                        <i class="fas fa-paper-plane"></i> Link Sent Automatically
                    </button>
                </div>
            `;
            
            console.log('🔍 Debug - Created link container HTML');
            
            // Add the container to the modal after the existing response actions
            const modalContent = this.callResponseModal.querySelector('.call-response-content');
            console.log('🔍 Debug - Modal content element:', modalContent);
            
            if (modalContent) {
                // Hide the existing response actions
                const existingActions = modalContent.querySelector('.response-actions');
                if (existingActions) {
                    existingActions.style.display = 'none';
                }
                
                // Add the new meeting link container
                modalContent.appendChild(linkContainer);
                console.log('🔍 Debug - Added link container to modal');
            } else {
                console.error('❌ Modal content not found!');
                throw new Error('Modal content element not found');
            }
            
            // Add event listeners
            const copyBtn = document.getElementById('copyLinkBtn');
            const joinBtn = document.getElementById('joinMeetingBtn');
            const testBtn = document.getElementById('testLinkBtn');
            const sendBtn = document.getElementById('sendLinkBtn');
            
            console.log('🔍 Debug - Event listener elements:', { copyBtn, joinBtn, testBtn, sendBtn });
            
            if (copyBtn) {
                copyBtn.addEventListener('click', () => {
                    const input = document.getElementById('meetingLinkInput');
                    const linkToCopy = input.value || meetingLink;
                    this.copyToClipboard(linkToCopy);
                });
            }
            
            if (joinBtn) {
                joinBtn.addEventListener('click', async () => {
                    console.log('🔍 Debug - Create & Join meeting clicked, opening:', meetingLink);
                    // Open Google Meet to create a new meeting
                    const newWindow = window.open(meetingLink, '_blank');
                    if (newWindow) {
                        newWindow.focus();
                        console.log('🔍 Debug - Google Meet window opened successfully');
                        this.showNotification('Google Meet opened! Creating meeting room...', 'success');
                        
                        // Wait a moment for the meeting to be created, then generate a valid link
                        setTimeout(() => {
                            this.createValidMeetingLink(psychologistName);
                        }, 2000);
                    } else {
                        console.error('❌ Failed to open meeting window - popup blocked?');
                        this.showNotification('Please allow popups to create the meeting', 'warning');
                    }
                });
            }
            
            if (testBtn) {
                testBtn.addEventListener('click', () => {
                    const input = document.getElementById('meetingLinkInput');
                    const linkToTest = input.value || meetingLink;
                    console.log('🔍 Debug - Test link clicked, opening:', linkToTest);
                    // Open the link to test
                    const newWindow = window.open(linkToTest, '_blank');
                    if (newWindow) {
                        newWindow.focus();
                        console.log('🔍 Debug - Test window opened successfully');
                        this.showNotification('Link test opened!', 'success');
                    } else {
                        console.error('❌ Failed to open test window - popup blocked?');
                        this.showNotification('Please allow popups to test the link', 'warning');
                    }
                });
            }
            
            if (sendBtn) {
                sendBtn.addEventListener('click', () => {
                    this.showNotification('The meeting link has already been sent to your psychologist automatically!', 'info');
                });
            }
            
            console.log('🔍 Debug - Successfully created Google Meet room interface');
            
        } catch (error) {
            console.error('❌ Error creating Google Meet room:', error);
            console.error('❌ Error stack:', error.stack);
            this.responseMessage.textContent = 'Error creating meeting room. Please try again.';
        }
    }
    
    // Generate a unique meeting ID in Google Meet format (xxx-yyyy-zzz)
    generateMeetingId() {
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        
        // Generate 3 parts: 3 chars, 4 chars, 3 chars
        const part1 = this.generateRandomString(chars, 3);
        const part2 = this.generateRandomString(chars, 4);
        const part3 = this.generateRandomString(chars, 3);
        
        return `${part1}-${part2}-${part3}`;
    }
    
    // Helper function to generate random string
    generateRandomString(chars, length) {
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    
    // Validate Google Meet link format
    validateGoogleMeetLink(link) {
        // Check if it matches either:
        // 1. Instant meeting: https://meet.google.com/new
        // 2. Specific meeting: https://meet.google.com/xxx-yyyy-zzz
        const instantMeetingPattern = /^https:\/\/meet\.google\.com\/new$/;
        const specificMeetingPattern = /^https:\/\/meet\.google\.com\/[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/;
        
        const isValid = instantMeetingPattern.test(link) || specificMeetingPattern.test(link);
        console.log('🔍 Debug - Link validation result:', isValid, 'for link:', link);
        return isValid;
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
    
    // Send meeting link to psychologist
    async sendMeetingLinkToPsychologist(meetingLink, meetingId) {
        try {
            console.log('🔍 Debug - Sending meeting link to psychologist');
            console.log('🔍 Debug - Meeting link:', meetingLink);
            console.log('🔍 Debug - Meeting ID:', meetingId);
            console.log('🔍 Debug - Current user:', this.currentUser);
            
            if (!this.currentUser) {
                console.error('❌ Current user is null!');
                this.showNotification('User not logged in', 'error');
                return;
            }
            
            const token = btoa(JSON.stringify(this.currentUser));
            console.log('🔍 Debug - Token created:', token);
            
            const requestBody = {
                meetingLink: meetingLink,
                meetingId: meetingId
            };
            console.log('🔍 Debug - Request body:', requestBody);
            
            const response = await fetch('http://localhost:5000/api/calls/send-meeting-link', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(requestBody)
            });
            
            console.log('🔍 Debug - Response status:', response.status);
            console.log('🔍 Debug - Response headers:', response.headers);
            
            const data = await response.json();
            console.log('🔍 Debug - Response data:', data);
            
            if (data.success) {
                this.showNotification('Meeting link sent to psychologist!', 'success');
                this.closeResponseModal();
            } else {
                console.error('❌ API returned success: false');
                console.error('❌ Error message:', data.message);
                this.showNotification(data.message || 'Failed to send meeting link', 'error');
            }
        } catch (error) {
            console.error('❌ Error sending meeting link:', error);
            console.error('❌ Error stack:', error.stack);
            this.showNotification('Failed to send meeting link', 'error');
        }
    }

    // Join meeting
    joinMeeting(meetingLink = null) {
        const link = meetingLink || this.currentCall?.meetingLink;
        if (link) {
            window.open(link, '_blank');
        }
        this.closeResponseModal();
    }

    // Close response modal
    closeResponseModal() {
        // Remove any existing meeting link container
        const existingContainer = this.callResponseModal.querySelector('.meeting-link-container');
        if (existingContainer) {
            existingContainer.remove();
        }
        
        // Show the original response actions
        const existingActions = this.callResponseModal.querySelector('.response-actions');
        if (existingActions) {
            existingActions.style.display = 'flex';
        }
        
        this.callResponseModal.style.display = 'none';
    }

    // Show meeting link popup
    showMeetingLinkPopup(meetingData) {
        console.log('🔍 Debug - showMeetingLinkPopup called with:', meetingData);
        const { meetingLink, psychologistName } = meetingData;
        
        // Create meeting link popup
        const popup = document.createElement('div');
        popup.className = 'meeting-link-popup';
        popup.innerHTML = `
            <div class="meeting-link-popup-content">
                <div class="meeting-link-popup-header">
                    <div class="meeting-link-popup-icon">
                        <i class="fas fa-video fa-3x"></i>
                    </div>
                    <div class="meeting-link-popup-info">
                        <h3>Meeting Link Received</h3>
                        <p class="psychologist-name">${psychologistName}</p>
                        <p class="popup-description">has shared a Google Meet link with you</p>
                    </div>
                </div>
                
                <div class="meeting-link-display">
                    <div class="link-container">
                        <input type="text" id="meetingLinkDisplay" value="${meetingLink}" readonly class="meeting-link-input">
                        <button id="copyMeetingLink" class="copy-btn">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
                
                <div class="meeting-link-popup-actions">
                    <button id="joinMeetingFromLink" class="meeting-link-btn join">
                        <i class="fas fa-video"></i>
                        <span>Join Meeting</span>
                    </button>
                    <button id="closeMeetingLinkPopup" class="meeting-link-btn close">
                        <i class="fas fa-times"></i>
                        <span>Close</span>
                    </button>
                </div>
                
                <div class="meeting-link-footer">
                    <p class="footer-text">Click "Join Meeting" to start your video session</p>
                </div>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(popup);
        
        // Add event listeners
        document.getElementById('joinMeetingFromLink').addEventListener('click', () => {
            const newWindow = window.open(meetingLink, '_blank');
            if (newWindow) {
                newWindow.focus();
                this.showNotification('Google Meet opened! You can now join the meeting.', 'success');
                this.closeMeetingLinkPopup(popup);
            } else {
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

    // Cleanup call state
    cleanupCall() {
        this.currentCall = null;
        this.hideCallInterface();
        
        if (this.callTimeout) {
            clearTimeout(this.callTimeout);
            this.callTimeout = null;
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MyPsychologist();
});
