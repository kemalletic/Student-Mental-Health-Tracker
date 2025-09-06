// Shared Call Notification System for Psychologist Pages
class CallNotificationSystem {
    constructor() {
        this.currentUser = null;
        this.socket = null;
        this.currentCall = null;
        this.callTimeout = null;
        this.incomingCallPopup = null;
        this.callTimer = null;
        this.incomingCallStudentName = null;
        this.incomingCallMessage = null;
        this.acceptCallBtn = null;
        this.declineCallBtn = null;
    }

    // Initialize the call notification system
    initialize() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        
        if (!this.currentUser || this.currentUser.role !== 'psychologist') {
            console.log('Call notifications only available for psychologists');
            return;
        }

        this.initializeDOM();
        this.connectToWebSocket();
        this.setupEventListeners();
        
        console.log('Call notification system initialized for psychologist:', this.currentUser.firstName);
    }

    // Initialize DOM elements
    initializeDOM() {
        // Create incoming call popup if it doesn't exist
        this.createIncomingCallPopup();
        
        // Get popup elements
        this.incomingCallPopup = document.getElementById('incomingCallPopup');
        this.callTimer = document.getElementById('callTimer');
        this.incomingCallStudentName = document.getElementById('incomingCallStudentName');
        this.incomingCallMessage = document.getElementById('incomingCallMessage');
        this.acceptCallBtn = document.getElementById('acceptCallBtn');
        this.declineCallBtn = document.getElementById('declineCallBtn');
    }

    // Create incoming call popup HTML
    createIncomingCallPopup() {
        // Check if popup already exists
        if (document.getElementById('incomingCallPopup')) {
            return;
        }

        const popupHTML = `
            <div id="incomingCallPopup" class="incoming-call-popup" style="display: none;">
                <div class="call-popup-content">
                    <div class="call-popup-header">
                        <h3>Incoming Call</h3>
                        <p id="incomingCallMessage">A student is calling you</p>
                    </div>
                    <div class="call-popup-avatar">
                        <i class="fas fa-user-graduate fa-3x"></i>
                    </div>
                    <div class="call-popup-info">
                        <h4 id="incomingCallStudentName">Student Name</h4>
                        <p>Student Session</p>
                    </div>
                    <div class="call-popup-timer">
                        <span id="callTimer">30</span> seconds remaining
                    </div>
                    <div class="call-popup-actions">
                        <button id="acceptCallBtn" class="call-btn accept">
                            <i class="fas fa-phone"></i>
                            Accept Call
                        </button>
                        <button id="declineCallBtn" class="call-btn decline">
                            <i class="fas fa-phone-slash"></i>
                            Decline Call
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Add popup to body
        document.body.insertAdjacentHTML('beforeend', popupHTML);

        // Add CSS styles if not already present
        this.addCallNotificationStyles();
    }

    // Add CSS styles for call notifications
    addCallNotificationStyles() {
        if (document.getElementById('callNotificationStyles')) {
            return;
        }

        const styles = `
            <style id="callNotificationStyles">
                /* Incoming Call Popup Styles - Consistent with existing call interface */
                .incoming-call-popup {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 2000;
                    backdrop-filter: blur(20px) saturate(180%);
                }

                .call-popup-content {
                    background: white;
                    border-radius: 24px;
                    padding: 3rem;
                    text-align: center;
                    max-width: 450px;
                    width: 90%;
                    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
                    animation: callModalSlideIn 0.4s ease-out;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }

                @keyframes callModalSlideIn {
                    from {
                        opacity: 0;
                        transform: scale(0.8) translateY(-50px);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }

                .call-popup-header h3 {
                    color: #2d3748;
                    margin-bottom: 0.75rem;
                    font-size: 1.8rem;
                    font-weight: 700;
                }

                .call-popup-header p {
                    color: #6c757d;
                    margin-bottom: 2.5rem;
                    font-size: 1.1rem;
                }

                .call-popup-avatar {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    border-radius: 50%;
                    width: 120px;
                    height: 120px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto 1.5rem;
                    color: white;
                    box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
                    border: 3px solid rgba(255, 255, 255, 0.2);
                    animation: callPulse 2s infinite;
                }

                @keyframes callPulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                }

                .call-popup-avatar i {
                    font-size: 3rem;
                }

                .call-popup-info h4 {
                    color: #2d3748;
                    margin-bottom: 0.75rem;
                    font-size: 1.4rem;
                    font-weight: 600;
                }

                .call-popup-info p {
                    color: #6c757d;
                    font-size: 1rem;
                    font-weight: 500;
                }

                .call-popup-timer {
                    background: linear-gradient(135deg, #f7fafc, #edf2f7);
                    padding: 1.25rem;
                    border-radius: 16px;
                    margin: 2rem 0;
                    font-weight: 600;
                    color: #4a5568;
                    font-size: 1.1rem;
                    border: 1px solid #e2e8f0;
                }

                .call-popup-actions {
                    display: flex;
                    justify-content: center;
                    gap: 1.5rem;
                }

                .call-btn {
                    padding: 1.25rem 2.5rem;
                    border: none;
                    border-radius: 50px;
                    font-size: 1rem;
                    font-weight: 600;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    transition: all 0.3s ease;
                    text-transform: uppercase;
                    letter-spacing: 0.8px;
                    position: relative;
                    overflow: hidden;
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
                }

                .call-btn::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
                    transition: left 0.6s;
                }

                .call-btn:hover::before {
                    left: 100%;
                }

                .call-btn.accept {
                    background: linear-gradient(135deg, #48bb78, #38a169);
                    color: white;
                }

                .call-btn.accept:hover {
                    background: linear-gradient(135deg, #38a169, #2f855a);
                    transform: translateY(-3px);
                    box-shadow: 0 8px 25px rgba(72, 187, 120, 0.3);
                }

                .call-btn.decline {
                    background: linear-gradient(135deg, #f56565, #e53e3e);
                    color: white;
                }

                .call-btn.decline:hover {
                    background: linear-gradient(135deg, #e53e3e, #c53030);
                    transform: translateY(-3px);
                    box-shadow: 0 8px 25px rgba(245, 101, 101, 0.3);
                }

                /* Meeting Link Popup Styles */
                .meeting-link-popup {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.8);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10001;
                    backdrop-filter: blur(15px);
                    animation: meetingPopupFadeIn 0.4s ease-out;
                }

                @keyframes meetingPopupFadeIn {
                    from {
                        opacity: 0;
                        backdrop-filter: blur(0px);
                    }
                    to {
                        opacity: 1;
                        backdrop-filter: blur(15px);
                    }
                }

                .meeting-link-popup-content {
                    background: white;
                    border-radius: 24px;
                    padding: 2.5rem;
                    text-align: center;
                    max-width: 500px;
                    width: 90%;
                    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
                    animation: meetingPopupSlideIn 0.5s ease-out;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    position: relative;
                    overflow: hidden;
                }

                @keyframes meetingPopupSlideIn {
                    from {
                        opacity: 0;
                        transform: scale(0.8) translateY(-50px);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }

                .meeting-link-popup-content::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .meeting-link-popup-header {
                    margin-bottom: 2rem;
                }

                .meeting-link-popup-icon {
                    width: 80px;
                    height: 80px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    margin: 0 auto 1.5rem;
                    box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
                    animation: meetingIconPulse 2s infinite;
                }

                @keyframes meetingIconPulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                }

                .meeting-link-popup-info h3 {
                    color: #2d3748;
                    margin-bottom: 0.75rem;
                    font-size: 1.75rem;
                    font-weight: 700;
                }

                .student-name {
                    color: #667eea;
                    font-size: 1.2rem;
                    font-weight: 600;
                    margin-bottom: 0.5rem;
                }

                .popup-description {
                    color: #6c757d;
                    font-size: 1rem;
                    margin: 0;
                }

                .meeting-link-display {
                    margin: 2rem 0;
                    padding: 1.5rem;
                    background: linear-gradient(135deg, #f8f9fa, #e9ecef);
                    border-radius: 16px;
                    border: 1px solid #dee2e6;
                }

                .link-container {
                    display: flex;
                    gap: 0.75rem;
                    align-items: center;
                }

                .meeting-link-input {
                    flex: 1;
                    padding: 1rem;
                    border: 2px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 0.95rem;
                    background: white;
                    color: #4a5568;
                    font-family: 'Courier New', monospace;
                    transition: all 0.2s ease;
                }

                .meeting-link-input:focus {
                    outline: none;
                    border-color: #667eea;
                    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
                }

                .copy-btn {
                    padding: 1rem;
                    background: linear-gradient(135deg, #ed8936, #dd6b20);
                    color: white;
                    border: none;
                    border-radius: 12px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-width: 50px;
                }

                .copy-btn:hover {
                    background: linear-gradient(135deg, #dd6b20, #c05621);
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(237, 137, 54, 0.3);
                }

                .meeting-link-popup-actions {
                    display: flex;
                    gap: 1rem;
                    justify-content: center;
                    margin-bottom: 1.5rem;
                }

                .meeting-link-btn {
                    padding: 1rem 2rem;
                    border: none;
                    border-radius: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    font-size: 1rem;
                    position: relative;
                    overflow: hidden;
                    min-width: 140px;
                    justify-content: center;
                }

                .meeting-link-btn::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
                    transition: left 0.6s;
                }

                .meeting-link-btn:hover::before {
                    left: 100%;
                }

                .meeting-link-btn.join {
                    background: linear-gradient(135deg, #48bb78, #38a169);
                    color: white;
                }

                .meeting-link-btn.join:hover {
                    background: linear-gradient(135deg, #38a169, #2f855a);
                    transform: translateY(-2px);
                    box-shadow: 0 8px 25px rgba(72, 187, 120, 0.3);
                }

                .meeting-link-btn.close {
                    background: linear-gradient(135deg, #f56565, #e53e3e);
                    color: white;
                }

                .meeting-link-btn.close:hover {
                    background: linear-gradient(135deg, #e53e3e, #c53030);
                    transform: translateY(-2px);
                    box-shadow: 0 8px 25px rgba(245, 101, 101, 0.3);
                }

                .meeting-link-footer {
                    border-top: 1px solid #e2e8f0;
                    padding-top: 1rem;
                }

                .footer-text {
                    color: #6c757d;
                    font-size: 0.9rem;
                    margin: 0;
                    font-style: italic;
                }

                @media (max-width: 768px) {
                    .meeting-link-popup-content {
                        padding: 2rem 1.5rem;
                        margin: 1rem;
                    }
                    
                    .meeting-link-popup-actions {
                        flex-direction: column;
                    }
                    
                    .meeting-link-btn {
                        min-width: auto;
                    }
                    
                    .link-container {
                        flex-direction: column;
                    }
                    
                    .copy-btn {
                        min-width: auto;
                        width: 100%;
                    }
                }

                /* Wait for Meeting Link Popup Styles */
                .wait-for-meeting-popup {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.8);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10002;
                    backdrop-filter: blur(15px);
                    animation: waitPopupFadeIn 0.4s ease-out;
                }

                @keyframes waitPopupFadeIn {
                    from {
                        opacity: 0;
                        backdrop-filter: blur(0px);
                    }
                    to {
                        opacity: 1;
                        backdrop-filter: blur(15px);
                    }
                }

                @keyframes waitPopupFadeOut {
                    from {
                        opacity: 1;
                        backdrop-filter: blur(15px);
                    }
                    to {
                        opacity: 0;
                        backdrop-filter: blur(0px);
                    }
                }

                .wait-popup-content {
                    background: white;
                    border-radius: 24px;
                    padding: 2.5rem;
                    text-align: center;
                    max-width: 450px;
                    width: 90%;
                    box-shadow: 0 25px 80px rgba(0, 0, 0, 0.4);
                    animation: waitPopupSlideIn 0.5s ease-out;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    position: relative;
                    overflow: hidden;
                }

                @keyframes waitPopupSlideIn {
                    from {
                        opacity: 0;
                        transform: scale(0.8) translateY(-50px);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }

                .wait-popup-content::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background: linear-gradient(135deg, #f6ad55, #ed8936);
                }

                .wait-popup-header {
                    margin-bottom: 2rem;
                }

                .wait-popup-icon {
                    width: 80px;
                    height: 80px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #f6ad55, #ed8936);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    margin: 0 auto 1.5rem;
                    box-shadow: 0 8px 32px rgba(246, 173, 85, 0.3);
                    animation: waitIconPulse 2s infinite;
                }

                @keyframes waitIconPulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                }

                .wait-popup-info h3 {
                    color: #2d3748;
                    margin-bottom: 0.75rem;
                    font-size: 1.75rem;
                    font-weight: 700;
                }

                .wait-popup-info .student-name {
                    color: #f6ad55;
                    font-size: 1.2rem;
                    font-weight: 600;
                    margin-bottom: 0.5rem;
                }

                .wait-description {
                    color: #6c757d;
                    font-size: 1rem;
                    margin: 0;
                }

                .wait-popup-status {
                    margin: 2rem 0;
                }

                .waiting-indicator {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 1rem;
                }

                .waiting-dots {
                    display: flex;
                    gap: 0.5rem;
                }

                .waiting-dots span {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #f6ad55, #ed8936);
                    animation: waitingDotBounce 1.4s infinite ease-in-out both;
                }

                .waiting-dots span:nth-child(1) {
                    animation-delay: -0.32s;
                }

                .waiting-dots span:nth-child(2) {
                    animation-delay: -0.16s;
                }

                @keyframes waitingDotBounce {
                    0%, 80%, 100% {
                        transform: scale(0);
                    }
                    40% {
                        transform: scale(1);
                    }
                }

                .waiting-text {
                    color: #4a5568;
                    font-size: 1.1rem;
                    font-weight: 500;
                    margin: 0;
                }

                .wait-popup-footer {
                    border-top: 1px solid #e2e8f0;
                    padding-top: 1rem;
                }

                .wait-popup-footer .footer-text {
                    color: #6c757d;
                    font-size: 0.9rem;
                    margin: 0;
                    font-style: italic;
                }

                @media (max-width: 768px) {
                    .wait-popup-content {
                        padding: 2rem 1.5rem;
                        margin: 1rem;
                    }
                }
            </style>
        `;

        document.head.insertAdjacentHTML('beforeend', styles);
    }

    // Connect to WebSocket
    connectToWebSocket() {
        this.socket = io('http://localhost:5000');
        
        this.socket.on('connect', () => {
            console.log('Call notification WebSocket connected');
            
            // Join as psychologist
            const joinData = {
                userId: this.currentUser.id,
                userType: 'psychologist',
                name: `${this.currentUser.firstName} ${this.currentUser.lastName}`
            };
            
            this.socket.emit('join', joinData);
        });
        
        this.socket.on('joined', (data) => {
            console.log('Psychologist joined WebSocket for call notifications:', data);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Call notification WebSocket disconnected');
        });
        
        this.socket.on('connect_error', (error) => {
            console.error('Call notification WebSocket connection error:', error);
        });

        // Handle incoming call notifications
        this.socket.on('incomingCall', (data) => {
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

    // Setup event listeners
    setupEventListeners() {
        if (this.acceptCallBtn) {
            this.acceptCallBtn.addEventListener('click', () => this.acceptCall());
        }
        
        if (this.declineCallBtn) {
            this.declineCallBtn.addEventListener('click', () => this.declineCall());
        }
    }

    // Handle incoming call
    handleIncomingCall(data) {
        const { callData } = data;
        this.currentCall = callData;
        
        console.log('Incoming call received:', callData);
        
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
        if (this.incomingCallPopup) {
            this.incomingCallPopup.style.display = 'flex';
        }
        
        // Play notification sound (if supported)
        this.playNotificationSound();
    }

    // Hide incoming call popup
    hideIncomingCallPopup() {
        if (this.incomingCallPopup) {
            this.incomingCallPopup.style.display = 'none';
        }
        this.stopCallTimer();
    }

    // Start call timer
    startCallTimer() {
        let timeLeft = 30;
        if (this.callTimer) {
            this.callTimer.textContent = timeLeft;
        }
        
        this.callTimeout = setInterval(() => {
            timeLeft--;
            if (this.callTimer) {
                this.callTimer.textContent = timeLeft;
            }
            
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

            const data = await response.json();
            
            if (data.success) {
                this.hideIncomingCallPopup();
                this.showWaitForMeetingLinkPopup(this.currentCall.studentName);
                this.currentCall = null;
            } else {
                this.showNotification(data.message || 'Failed to accept call', 'error');
            }
        } catch (error) {
            console.error('Error accepting call:', error);
            this.showNotification('Error accepting call', 'error');
        }
    }

    // Decline call
    async declineCall() {
        if (!this.currentCall) return;

        try {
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

            if (response.ok) {
                this.hideIncomingCallPopup();
                this.showNotification('Call declined', 'info');
                this.currentCall = null;
            } else {
                throw new Error('Failed to decline call');
            }
        } catch (error) {
            console.error('Error declining call:', error);
            this.showNotification('Error declining call', 'error');
        }
    }

    // Handle call cancelled
    handleCallCancelled(data) {
        console.log('Call cancelled:', data);
        this.hideIncomingCallPopup();
        this.currentCall = null;
        this.showNotification('Call was cancelled by student', 'info');
    }

    // Handle meeting link received
    handleMeetingLinkReceived(data) {
        console.log('Meeting link received:', data);
        const { meetingData } = data;
        this.showMeetingLinkPopup(meetingData);
    }

    // Play notification sound
    playNotificationSound() {
        // Create a simple notification sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Could not play notification sound:', error);
        }
    }

    // Show wait for meeting link popup
    showWaitForMeetingLinkPopup(studentName) {
        // Create wait popup
        const popup = document.createElement('div');
        popup.className = 'wait-for-meeting-popup';
        popup.innerHTML = `
            <div class="wait-popup-content">
                <div class="wait-popup-header">
                    <div class="wait-popup-icon">
                        <i class="fas fa-clock fa-3x"></i>
                    </div>
                    <div class="wait-popup-info">
                        <h3>Call Accepted</h3>
                        <p class="student-name">${studentName}</p>
                        <p class="wait-description">is preparing to share a meeting link with you</p>
                    </div>
                </div>
                
                <div class="wait-popup-status">
                    <div class="waiting-indicator">
                        <div class="waiting-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                        <p class="waiting-text">Waiting for meeting link...</p>
                    </div>
                </div>
                
                <div class="wait-popup-footer">
                    <p class="footer-text">The student will send you a Google Meet link shortly</p>
                </div>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(popup);
        
        // Auto-hide after 30 seconds if no meeting link received
        setTimeout(() => {
            if (document.body.contains(popup)) {
                this.closeWaitForMeetingLinkPopup(popup);
            }
        }, 30000);
    }

    // Close wait for meeting link popup
    closeWaitForMeetingLinkPopup(popup) {
        if (popup && document.body.contains(popup)) {
            popup.style.animation = 'waitPopupFadeOut 0.3s ease-out';
            setTimeout(() => {
                if (document.body.contains(popup)) {
                    document.body.removeChild(popup);
                }
            }, 300);
        }
    }

    // Show meeting link popup
    showMeetingLinkPopup(meetingData) {
        const { meetingLink, studentName } = meetingData;
        
        // Close any existing wait popup
        const existingWaitPopup = document.querySelector('.wait-for-meeting-popup');
        if (existingWaitPopup) {
            this.closeWaitForMeetingLinkPopup(existingWaitPopup);
        }
        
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
                        <p class="student-name">${studentName}</p>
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

    // Show notification message
    showNotification(message, type = 'info') {
        // Try to use existing notification system if available
        if (typeof showMessage === 'function') {
            showMessage(message, type);
        } else {
            // Fallback to alert
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Cleanup
    destroy() {
        if (this.socket) {
            this.socket.disconnect();
        }
        this.stopCallTimer();
    }
}

// Global instance
window.callNotificationSystem = new CallNotificationSystem();

// Auto-initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Only initialize for psychologist users
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && currentUser.role === 'psychologist') {
        window.callNotificationSystem.initialize();
    }
});

// Export for manual initialization if needed
window.CallNotificationSystem = CallNotificationSystem;
