class ZoomIntegration {
    constructor() {
        this.currentUser = null;
        this.initializeElements();
        this.checkAuthentication();
        this.setupEventListeners();
    }

    initializeElements() {
        this.userName = document.getElementById('userName');
        this.mobileUserName = document.getElementById('mobileUserName');
        this.mobileUserRole = document.getElementById('mobileUserRole');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        
        // Zoom-specific elements
        this.createZoomMeetingBtn = document.getElementById('createZoomMeetingBtn');
        this.joinZoomMeetingBtn = document.getElementById('joinZoomMeetingBtn');
        this.joinScheduledZoomBtn = document.getElementById('joinScheduledZoomBtn');
        this.zoomMeetingId = document.getElementById('zoomMeetingId');
        this.zoomPassword = document.getElementById('zoomPassword');
        this.zoomMeetingStatus = document.getElementById('zoomMeetingStatus');
        this.zoomStatusMessage = document.getElementById('zoomStatusMessage');
        this.openZoomBtn = document.getElementById('openZoomBtn');
        this.copyZoomLinkBtn = document.getElementById('copyZoomLinkBtn');
        this.cancelZoomMeetingBtn = document.getElementById('cancelZoomMeetingBtn');
        this.meetingDetails = document.getElementById('meetingDetails');
        this.meetingIdDisplay = document.getElementById('meetingIdDisplay');
        this.meetingPasswordDisplay = document.getElementById('meetingPasswordDisplay');
        this.meetingUrlDisplay = document.getElementById('meetingUrlDisplay');
        this.nextZoomSessionInfo = document.getElementById('nextZoomSessionInfo');
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }

        // Update user names in both desktop and mobile navbars
        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Student';
        
        if (this.userName) this.userName.textContent = fullName;
        if (this.mobileUserName) this.mobileUserName.textContent = fullName;
        if (this.mobileUserRole) this.mobileUserRole.textContent = this.currentUser.role || 'Student';
    }

    setupEventListeners() {
        if (this.logoutBtn) {
            this.logoutBtn.addEventListener('click', () => this.logout());
        }
        if (this.mobileLogoutBtn) {
            this.mobileLogoutBtn.addEventListener('click', () => this.logout());
        }
        
        // Zoom-specific event listeners
        if (this.createZoomMeetingBtn) {
            this.createZoomMeetingBtn.addEventListener('click', () => this.createZoomMeeting());
        }
        if (this.joinZoomMeetingBtn) {
            this.joinZoomMeetingBtn.addEventListener('click', () => this.joinZoomMeeting());
        }
        if (this.joinScheduledZoomBtn) {
            this.joinScheduledZoomBtn.addEventListener('click', () => this.joinScheduledMeeting());
        }
        if (this.openZoomBtn) {
            this.openZoomBtn.addEventListener('click', () => this.openInZoom());
        }
        if (this.copyZoomLinkBtn) {
            this.copyZoomLinkBtn.addEventListener('click', () => this.copyZoomLink());
        }
        if (this.cancelZoomMeetingBtn) {
            this.cancelZoomMeetingBtn.addEventListener('click', () => this.cancelZoomMeeting());
        }
    }

    async createZoomMeeting() {
        try {
            this.showMeetingStatus('Creating Zoom meeting...');
            
            // Generate a unique meeting ID (simulated)
            const meetingId = this.generateMeetingId();
            const password = this.generatePassword();
            const joinUrl = `https://zoom.us/j/${meetingId}`;
            
            // Display meeting details
            this.meetingIdDisplay.textContent = meetingId;
            this.meetingPasswordDisplay.textContent = password;
            this.meetingUrlDisplay.textContent = joinUrl;
            
            this.showMeetingStatus('Meeting created successfully! Share the details with your psychologist.');
            this.showMeetingDetails();
            
        } catch (error) {
            console.error('Error creating Zoom meeting:', error);
            this.showMeetingStatus('Failed to create meeting. Please try again.');
        }
    }

    async joinZoomMeeting() {
        const meetingId = this.zoomMeetingId.value.trim();
        const password = this.zoomPassword.value.trim();
        
        if (!meetingId) {
            this.showNotification('Please enter a meeting ID', 'error');
            return;
        }
        
        try {
            this.showMeetingStatus('Joining Zoom meeting...');
            
            // Simulate joining process
            setTimeout(() => {
                this.showMeetingStatus('Joining meeting...');
                // In a real implementation, this would open Zoom with the meeting ID
                window.open(`https://zoom.us/j/${meetingId}`, '_blank');
            }, 1000);
            
        } catch (error) {
            console.error('Error joining Zoom meeting:', error);
            this.showMeetingStatus('Failed to join meeting. Please try again.');
        }
    }

    async joinScheduledMeeting() {
        // This would typically fetch scheduled meetings from backend
        this.showNotification('No scheduled meetings found', 'info');
    }

    openInZoom() {
        const meetingId = this.meetingIdDisplay.textContent;
        if (meetingId) {
            window.open(`https://zoom.us/j/${meetingId}`, '_blank');
        }
    }

    async copyZoomLink() {
        const joinUrl = this.meetingUrlDisplay.textContent;
        if (joinUrl) {
            try {
                await navigator.clipboard.writeText(joinUrl);
                this.showNotification('Meeting link copied to clipboard!', 'success');
            } catch (error) {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = joinUrl;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                this.showNotification('Meeting link copied to clipboard!', 'success');
            }
        }
    }

    cancelZoomMeeting() {
        this.hideMeetingStatus();
        this.hideMeetingDetails();
        this.zoomMeetingId.value = '';
        this.zoomPassword.value = '';
    }

    showMeetingStatus(message) {
        if (this.zoomMeetingStatus && this.zoomStatusMessage) {
            this.zoomStatusMessage.textContent = message;
            this.zoomMeetingStatus.style.display = 'block';
        }
    }

    hideMeetingStatus() {
        if (this.zoomMeetingStatus) {
            this.zoomMeetingStatus.style.display = 'none';
        }
    }

    showMeetingDetails() {
        if (this.meetingDetails) {
            this.meetingDetails.style.display = 'block';
        }
    }

    hideMeetingDetails() {
        if (this.meetingDetails) {
            this.meetingDetails.style.display = 'none';
        }
    }

    generateMeetingId() {
        // Generate a random 9-digit meeting ID
        return Math.floor(100000000 + Math.random() * 900000000).toString();
    }

    generatePassword() {
        // Generate a random 6-character password
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let password = '';
        for (let i = 0; i < 6; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
        `;
        
        // Set background color based on type
        switch(type) {
            case 'success':
                notification.style.background = '#28a745';
                break;
            case 'error':
                notification.style.background = '#dc3545';
                break;
            case 'warning':
                notification.style.background = '#ffc107';
                notification.style.color = '#212529';
                break;
            default:
                notification.style.background = '#17a2b8';
        }
        
        // Add to page
        document.body.appendChild(notification);
        
        // Remove after 5 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 5000);
    }

    logout() {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        window.location.href = 'login.html';
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ZoomIntegration();
});

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style); 