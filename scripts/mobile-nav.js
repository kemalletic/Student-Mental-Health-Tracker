// Mobile Navigation Functionality
document.addEventListener('DOMContentLoaded', function() {
    // Mobile navigation elements
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu');
    const mobileNavClose = document.querySelector('.mobile-nav-close');

    // Mobile navigation functionality
    if (mobileNavToggle) {
        mobileNavToggle.addEventListener('click', function() {
            mobileNavOverlay.classList.add('active');
            mobileNavMenu.classList.add('active');
        });
    }

    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
        });
    }

    if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener('click', function() {
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
        });
    }

    // Handle mobile logout if it exists
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('authToken');
            window.location.href = 'index.html';
        });
    }

    // Handle mobile profile button if it exists
    const mobileProfileBtn = document.getElementById('mobileLoginBtn');
    if (mobileProfileBtn) {
        mobileProfileBtn.addEventListener('click', function() {
            // Add profile functionality here
            console.log('Profile button clicked');
        });
    }

    // Close mobile menu when clicking on navigation links
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-links a');
    mobileNavLinks.forEach(link => {
        link.addEventListener('click', function() {
            // Close mobile menu
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
            
            // If it's the home link, ensure proper navigation
            if (link.getAttribute('href') === 'index.html') {
                // Small delay to ensure menu closes before navigation
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 100);
            }
        });
    });

    // Close mobile menu when pressing Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            mobileNavOverlay.classList.remove('active');
            mobileNavMenu.classList.remove('active');
        }
    });
}); 