class ExternalVideoCall {
    constructor() {
        this.currentUser = null;
        this.platformInfo = {
            googleMeet: {
                url: 'https://meet.google.com',
                name: 'Google Meet',
                description: 'Free video calling with Google account'
            },
            zoom: {
                url: 'https://zoom.us',
                name: 'Zoom',
                description: 'Professional video conferencing platform'
            },
            teams: {
                url: 'https://teams.microsoft.com',
                name: 'Microsoft Teams',
                description: 'Integrated communication platform'
            },
            skype: {
                url: 'https://web.skype.com',
                name: 'Skype',
                description: 'Simple and reliable video calling'
            }
        };
        
        this.initializeElements();
        this.checkAuthentication();
        this.setupEventListeners();
    }

    initializeElements() {
        this.userName = document.getElementById('userName');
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

    setupEventListeners() {
        this.logoutBtn.addEventListener('click', () => this.logout());
    }

    // Platform-specific functions
    openGoogleMeet() {
        this.openPlatform('googleMeet');
    }

    openZoom() {
        this.openPlatform('zoom');
    }

    openTeams() {
        this.openPlatform('teams');
    }

    openSkype() {
        this.openPlatform('skype');
    }

    openPlatform(platform) {
        const platformData = this.platformInfo[platform];
        if (platformData) {
            // Open in new tab
            window.open(platformData.url, '_blank');
            
            // Show notification
            this.showNotification(`Opening ${platformData.name}...`, 'info');
            
            // Log the action
            this.logPlatformUsage(platform);
        }
    }

    copyGoogleMeetInfo() {
        this.copyPlatformInfo('googleMeet');
    }

    copyZoomInfo() {
        this.copyPlatformInfo('zoom');
    }

    copyTeamsInfo() {
        this.copyPlatformInfo('teams');
    }

    copySkypeInfo() {
        this.copyPlatformInfo('skype');
    }

    copyPlatformInfo(platform) {
        const platformData = this.platformInfo[platform];
        if (platformData) {
            const info = `${platformData.name}\n${platformData.description}\nURL: ${platformData.url}`;
            
            this.copyToClipboard(info);
            this.showNotification(`${platformData.name} information copied to clipboard!`, 'success');
        }
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
        } catch (error) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
        }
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
            z-index: 1000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        `;

        // Set background color based on type
        if (type === 'success') {
            notification.style.background = '#28a745';
        } else if (type === 'error') {
            notification.style.background = '#dc3545';
        } else {
            notification.style.background = '#007bff';
        }

        // Add to page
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

    async logPlatformUsage(platform) {
        try {
            const response = await fetch('http://localhost:5000/api/logs/platform-usage', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: this.currentUser.id,
                    platform: platform,
                    timestamp: new Date().toISOString(),
                    userType: 'student'
                })
            });

            if (!response.ok) {
                console.error('Failed to log platform usage');
            }
        } catch (error) {
            console.error('Error logging platform usage:', error);
        }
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
    new ExternalVideoCall();
});

// Make functions globally available for onclick handlers
window.openGoogleMeet = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.openGoogleMeet();
    }
};

window.openZoom = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.openZoom();
    }
};

window.openTeams = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.openTeams();
    }
};

window.openSkype = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.openSkype();
    }
};

window.copyGoogleMeetInfo = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.copyGoogleMeetInfo();
    }
};

window.copyZoomInfo = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.copyZoomInfo();
    }
};

window.copyTeamsInfo = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.copyTeamsInfo();
    }
};

window.copySkypeInfo = function() {
    if (window.externalVideoCall) {
        window.externalVideoCall.copySkypeInfo();
    }
}; 