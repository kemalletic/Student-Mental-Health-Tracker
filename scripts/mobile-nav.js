// Mobile Navigation Functionality
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Mobile nav script loaded on:', window.location.pathname);
    // Add a longer delay to ensure all scripts and DOM elements have loaded
    setTimeout(initializeMobileNav, 500);
});

function initializeMobileNav() {
    console.log('🔧 Initializing mobile navigation...');
    
    // Mobile navigation elements - check for all possible selectors
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle') || 
                           document.querySelector('.dashboard-mobile-nav') || 
                           document.querySelector('#mobileNavToggle');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu.dashboard-mobile-nav') || 
                         document.querySelector('.mobile-nav-menu.landing-mobile-nav') || 
                         document.querySelector('.mobile-nav-menu');
    const mobileNavClose = document.querySelector('.mobile-nav-close');

    // Debug logging
    console.log('🔍 Mobile nav elements found:');
    console.log('Toggle button:', mobileNavToggle);
    console.log('Overlay:', mobileNavOverlay);
    console.log('Menu:', mobileNavMenu);
    console.log('Close button:', mobileNavClose);
    console.log('Current page:', window.location.pathname);
    
    // Check if elements exist, retry if not found
    if (!mobileNavToggle || !mobileNavOverlay || !mobileNavMenu || !mobileNavClose) {
        console.log('⚠️ Some mobile nav elements not found, retrying in 1 second...');
        setTimeout(initializeMobileNav, 1000);
        return;
    }
    
    if (!mobileNavMenu) {
        console.error('❌ Mobile nav menu not found!');
        return;
    }

    // Mobile navigation functionality
    if (mobileNavToggle) {
        console.log('✅ Mobile nav toggle button found, adding event listener');
        mobileNavToggle.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🎯 Mobile nav toggle clicked on:', window.location.pathname);
            
            // Toggle the mobile navigation
            if (mobileNavOverlay) {
                console.log('🔄 Overlay classes before toggle:', mobileNavOverlay.className);
                mobileNavOverlay.classList.toggle('show');
                console.log('🔄 Overlay classes after toggle:', mobileNavOverlay.className);
            }
            if (mobileNavMenu) {
                console.log('🔄 Menu classes before toggle:', mobileNavMenu.className);
                mobileNavMenu.classList.toggle('show');
                console.log('🔄 Menu classes after toggle:', mobileNavMenu.className);
                
                // Prevent body scroll when sidebar is open
                document.body.style.overflow = mobileNavMenu.classList.contains('show') ? 'hidden' : '';
            }
        });
    } else {
        console.error('❌ Mobile nav toggle button not found on:', window.location.pathname);
        console.error('Available buttons:', document.querySelectorAll('button'));
    }

    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Mobile nav close clicked');
            closeMobileNav();
        });
    } else {
        console.warn('Mobile nav close button not found!');
    }

    if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener('click', function() {
            console.log('Mobile nav overlay clicked');
            closeMobileNav();
        });
    }

    // Function to close mobile navigation with smooth animation
    function closeMobileNav() {
        if (mobileNavMenu) {
            mobileNavMenu.classList.remove('show');
        }
        if (mobileNavOverlay) {
            mobileNavOverlay.classList.remove('show');
        }
        // Restore body scroll
        document.body.style.overflow = '';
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
            mobileNavOverlay.classList.remove('show');
            mobileNavMenu.classList.remove('show');
            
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
            closeMobileNav();
        }
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', function(event) {
        if (window.innerWidth <= 768) {
            const isClickInsideNav = mobileNavMenu && mobileNavMenu.contains(event.target);
            const isClickOnToggle = mobileNavToggle && mobileNavToggle.contains(event.target);
            
            if (!isClickInsideNav && !isClickOnToggle && mobileNavMenu && mobileNavMenu.classList.contains('show')) {
                closeMobileNav();
            }
        }
    });

    // Handle window resize
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768) {
            // Reset sidebar state on larger screens
            closeMobileNav();
        }
    });

    // Add active state to current page navigation item
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-links a, .mobile-nav-links a');
    
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        const isCurrentPage = href === currentPage || 
                             (currentPage === 'index.html' && href === '#dashboard') ||
                             (currentPage === 'student-dashboard.html' && href === '#dashboard');
        
        if (isCurrentPage) {
            link.parentElement.classList.add('active');
        } else {
            link.parentElement.classList.remove('active');
        }
    });

    // Monitor for class changes (debugging)
    if (mobileNavOverlay) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    console.log('🔍 Overlay class changed:', mobileNavOverlay.className);
                }
            });
        });
        observer.observe(mobileNavOverlay, { attributes: true, attributeFilter: ['class'] });
    }

    if (mobileNavMenu) {
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    console.log('🔍 Menu class changed:', mobileNavMenu.className);
                }
            });
        });
        observer.observe(mobileNavMenu, { attributes: true, attributeFilter: ['class'] });
    }
} 