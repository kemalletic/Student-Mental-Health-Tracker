// API Configuration
const API_CONFIG = {
    // Backend server URL - change this to match your backend port
    BASE_URL: 'http://localhost:5000',
    
    // API endpoints
    ENDPOINTS: {
        AUTH: '/api/auth',
        ASSESSMENTS: '/api/assessments',
        CHAT: '/api/chat',
        // CALLS: '/api/calls', // Removed
        ADMIN: '/api/admin',
        NOTIFICATIONS: '/api/auth/notifications'
    }
};

// Helper function to build full API URLs
function buildApiUrl(endpoint) {
    return `${API_CONFIG.BASE_URL}${endpoint}`;
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { API_CONFIG, buildApiUrl };
}
