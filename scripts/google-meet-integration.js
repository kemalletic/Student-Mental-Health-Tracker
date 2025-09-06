class GoogleMeetIntegration {
    constructor() {
        this.currentUser = null;
        this.currentMeeting = null;
        this.psychologistInfo = null;
        
        this.initializeElements();
        this.checkAuthentication();
        this.setupEventListeners();
        this.loadPsychologistInfo();
        this.loadScheduledMeetings();
    }

    initializeElements() {
        // Buttons
        this.createMeetingBtn = document.getElementById('createMeetingBtn');
        this.joinMeetingBtn = document.getElementById('joinMeetingBtn');
        this.joinScheduledBtn = document.getElementById('joinScheduledBtn');
        this.openMeetBtn = document.getElementById('openMeetBtn');
        this.copyLinkBtn = document.getElementById('copyLinkBtn');
        this.cancelMeetingBtn = document.getElementById('cancelMeetingBtn');
        
        // Inputs
        this.meetingCode = document.getElementById('meetingCode');
        
        // Status elements
        this.meetingStatus = document.getElementById('meetingStatus');
        this.statusMessage = document.getElementById('statusMessage');
        this.nextSessionInfo = document.getElementById('nextSessionInfo');
        this.userName = document.getElementById('userName');
        
        // Logout
        this.logoutBtn = document.getElementById('logoutBtn');
    }

    checkAuthentication() {
        this.currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!this.currentUser) {
            window.location.href = 'login.html';
            return;
        }

        const fullName = this.currentUser.firstName && this.currentUser.lastName ? 
            `${this.currentUser.firstName} ${this.currentUser.lastName}` : 'Student';
        this.userName.textContent = fullName;
    }

    async loadPsychologistInfo() {
        try {
            const response = await fetch(`http://localhost:5000/api/auth/student/psychologist/${this.currentUser.id}`);
            const data = await response.json();
            
            if (data && data.psychologist) {
                this.psychologistInfo = data.psychologist;
            } else {
                console.log('No psychologist assigned to this student');
            }
        } catch (error) {
            console.error('Error loading psychologist info:', error);
        }
    }

    async loadScheduledMeetings() {
        // This would typically fetch from your backend
        // For now, we'll simulate a scheduled meeting
        const nextSession = {
            date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
            time: '14:00',
            psychologistName: this.psychologistInfo ? 
                `Dr. ${this.psychologistInfo.firstName} ${this.psychologistInfo.lastName}` : 
                'Your Psychologist',
            meetingLink: null
        };

        this.nextSessionInfo.textContent = 
            `${nextSession.date.toLocaleDateString()} at ${nextSession.time} with ${nextSession.psychologistName}`;
    }

    setupEventListeners() {
        this.createMeetingBtn.addEventListener('click', () => this.createMeeting());
        this.joinMeetingBtn.addEventListener('click', () => this.joinMeeting());
        this.joinScheduledBtn.addEventListener('click', () => this.joinScheduledMeeting());
        this.openMeetBtn.addEventListener('click', () => this.openInGoogleMeet());
        this.copyLinkBtn.addEventListener('click', () => this.copyMeetingLink());
        this.cancelMeetingBtn.addEventListener('click', () => this.cancelMeeting());
        this.logoutBtn.addEventListener('click', () => this.logout());

        // Handle Enter key in meeting code input
        this.meetingCode.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.joinMeeting();
            }
        });
    }

    async createMeeting() {
        try {
            this.statusMessage.textContent = 'Creating Google Meet session...';
            this.meetingStatus.style.display = 'block';
            this.createMeetingBtn.disabled = true;

            // Generate a unique meeting ID
            const meetingId = this.generateMeetingId();
            const meetingLink = `https://meet.google.com/${meetingId}`;
            
            this.currentMeeting = {
                id: meetingId,
                link: meetingLink,
                createdBy: this.currentUser.id,
                createdAt: new Date(),
                participants: [this.currentUser.id]
            };

            // Save meeting to backend (optional)
            await this.saveMeetingToBackend();

            this.statusMessage.textContent = 'Meeting created successfully! Share the link with your psychologist.';
            this.openMeetBtn.style.display = 'inline-flex';
            this.copyLinkBtn.style.display = 'inline-flex';

        } catch (error) {
            console.error('Error creating meeting:', error);
            this.statusMessage.textContent = 'Failed to create meeting. Please try again.';
        } finally {
            this.createMeetingBtn.disabled = false;
        }
    }

    async joinMeeting() {
        const code = this.meetingCode.value.trim();
        
        if (!code) {
            alert('Please enter a meeting code or link');
            return;
        }

        let meetingLink = code;
        
        // If it's just a code, convert to full link
        if (!code.includes('meet.google.com')) {
            meetingLink = `https://meet.google.com/${code}`;
        }

        // Validate Google Meet link format
        if (!this.isValidGoogleMeetLink(meetingLink)) {
            alert('Please enter a valid Google Meet link or code');
            return;
        }

        // Open the meeting in a new tab
        window.open(meetingLink, '_blank');
        
        // Clear the input
        this.meetingCode.value = '';
    }

    async joinScheduledMeeting() {
        // This would typically check if the scheduled meeting is ready
        // For now, we'll create a new meeting for the scheduled session
        await this.createMeeting();
    }

    openInGoogleMeet() {
        if (this.currentMeeting && this.currentMeeting.link) {
            window.open(this.currentMeeting.link, '_blank');
        }
    }

    async copyMeetingLink() {
        if (this.currentMeeting && this.currentMeeting.link) {
            try {
                await navigator.clipboard.writeText(this.currentMeeting.link);
                this.showNotification('Meeting link copied to clipboard!', 'success');
            } catch (error) {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = this.currentMeeting.link;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
                this.showNotification('Meeting link copied to clipboard!', 'success');
            }
        }
    }

    cancelMeeting() {
        this.currentMeeting = null;
        this.meetingStatus.style.display = 'none';
        this.createMeetingBtn.disabled = false;
        this.statusMessage.textContent = 'Meeting cancelled';
    }

    async saveMeetingToBackend() {
        try {
            const response = await fetch('http://localhost:5000/api/meetings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    meetingId: this.currentMeeting.id,
                    link: this.currentMeeting.link,
                    createdBy: this.currentMeeting.createdBy,
                    psychologistId: this.psychologistInfo?.id,
                    studentId: this.currentUser.id
                })
            });

            if (!response.ok) {
                throw new Error('Failed to save meeting');
            }
        } catch (error) {
            console.error('Error saving meeting:', error);
            // Don't throw - meeting creation can still succeed
        }
    }

    generateMeetingId() {
        // Generate a Google Meet-like meeting ID
        const chars = 'abcdefghijklmnopqrstuvwxyz';
        let result = '';
        for (let i = 0; i < 3; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        result += '-';
        for (let i = 0; i < 4; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        result += '-';
        for (let i = 0; i < 3; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    isValidGoogleMeetLink(link) {
        // Basic validation for Google Meet links
        const meetRegex = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
        return meetRegex.test(link);
    }

    showNotification(message, type = 'info') {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem;
            border-radius: 6px;
            color: white;
            font-weight: 500;
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;

        if (type === 'success') {
            notification.style.background = '#28a745';
        } else if (type === 'error') {
            notification.style.background = '#dc3545';
        } else {
            notification.style.background = '#007bff';
        }

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    logout() {
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    }
}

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

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new GoogleMeetIntegration();
}); 