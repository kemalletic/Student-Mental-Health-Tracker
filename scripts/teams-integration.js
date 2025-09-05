class TeamsIntegration {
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
        
        // Teams-specific elements
        this.createTeamsMeetingBtn = document.getElementById('createTeamsMeetingBtn');
        this.joinTeamsMeetingBtn = document.getElementById('joinTeamsMeetingBtn');
        this.joinScheduledTeamsBtn = document.getElementById('joinScheduledTeamsBtn');
        this.teamsMeetingLink = document.getElementById('teamsMeetingLink');
        this.teamsMeetingStatus = document.getElementById('teamsMeetingStatus');
        this.teamsStatusMessage = document.getElementById('teamsStatusMessage');
        this.openTeamsBtn = document.getElementById('openTeamsBtn');
        this.copyTeamsLinkBtn = document.getElementById('copyTeamsLinkBtn');
        this.cancelTeamsMeetingBtn = document.getElementById('cancelTeamsMeetingBtn');
        this.teamsMeetingDetails = document.getElementById('teamsMeetingDetails');
        this.teamsMeetingIdDisplay = document.getElementById('teamsMeetingIdDisplay');
        this.teamsMeetingUrlDisplay = document.getElementById('teamsMeetingUrlDisplay');
        this.nextTeamsSessionInfo = document.getElementById('nextTeamsSessionInfo');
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
        
        // Teams-specific event listeners
        if (this.createTeamsMeetingBtn) {
            this.createTeamsMeetingBtn.addEventListener('click', () => this.createTeamsMeeting());
        }
        if (this.joinTeamsMeetingBtn) {
            this.joinTeamsMeetingBtn.addEventListener('click', () => this.joinTeamsMeeting());
        }
        if (this.joinScheduledTeamsBtn) {
            this.joinScheduledTeamsBtn.addEventListener('click', () => this.joinScheduledMeeting());
        }
        if (this.openTeamsBtn) {
            this.openTeamsBtn.addEventListener('click', () => this.openInTeams());
        }
        if (this.copyTeamsLinkBtn) {
            this.copyTeamsLinkBtn.addEventListener('click', () => this.copyTeamsLink());
        }
        if (this.cancelTeamsMeetingBtn) {
            this.cancelTeamsMeetingBtn.addEventListener('click', () => this.cancelTeamsMeeting());
        }
    }

    async createTeamsMeeting() {
        try {
            this.showMeetingStatus('Creating Teams meeting...');
            
            // Generate a unique meeting ID (simulated)
            const meetingId = this.generateMeetingId();
            const joinUrl = `https://teams.microsoft.com/l/meetup-join/${meetingId}`;
            
            // Display meeting details
            this.teamsMeetingIdDisplay.textContent = meetingId;
            this.teamsMeetingUrlDisplay.textContent = joinUrl;
            
            this.showMeetingStatus('Meeting created successfully! Share the link with your psychologist.');
            this.showMeetingDetails();
            
        } catch (error) {
            console.error('Error creating Teams meeting:', error);
            this.showMeetingStatus('Failed to create meeting. Please try again.');
        }
    }

    async joinTeamsMeeting() {
        const meetingLink = this.teamsMeetingLink.value.trim();
        
        if (!meetingLink) {
            this.showNotification('Please enter a meeting link', 'error');
            return;
        }
        
        try {
            this.showMeetingStatus('Joining Teams meeting...');
            
            // Simulate joining process
            setTimeout(() => {
                this.showMeetingStatus('Joining meeting...');
                // In a real implementation, this would open Teams with the meeting link
                window.open(meetingLink, '_blank');
            }, 1000);
            
        } catch (error) {
            console.error('Error joining Teams meeting:', error);
            this.showMeetingStatus('Failed to join meeting. Please try again.');
        }
    }

    async joinScheduledMeeting() {
        // This would typically fetch scheduled meetings from backend
        this.showNotification('No scheduled meetings found', 'info');
    }

    openInTeams() {
        const joinUrl = this.teamsMeetingUrlDisplay.textContent;
        if (joinUrl) {
            window.open(joinUrl, '_blank');
        }
    }

    async copyTeamsLink() {
        const joinUrl = this.teamsMeetingUrlDisplay.textContent;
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

    cancelTeamsMeeting() {
        this.hideMeetingStatus();
        this.hideMeetingDetails();
        this.teamsMeetingLink.value = '';
    }

    showMeetingStatus(message) {
        if (this.teamsMeetingStatus && this.teamsStatusMessage) {
            this.teamsStatusMessage.textContent = message;
            this.teamsMeetingStatus.style.display = 'block';
        }
    }

    hideMeetingStatus() {
        if (this.teamsMeetingStatus) {
            this.teamsMeetingStatus.style.display = 'none';
        }
    }

    showMeetingDetails() {
        if (this.teamsMeetingDetails) {
            this.teamsMeetingDetails.style.display = 'block';
        }
    }

    hideMeetingDetails() {
        if (this.teamsMeetingDetails) {
            this.teamsMeetingDetails.style.display = 'none';
        }
    }

    generateMeetingId() {
        // Generate a random meeting ID for Teams
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let meetingId = '';
        for (let i = 0; i < 12; i++) {
            meetingId += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return meetingId;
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
    new TeamsIntegration();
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