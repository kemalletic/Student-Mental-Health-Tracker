// Dashboard Navigation Mobile Functionality
document.addEventListener('DOMContentLoaded', function() {
    const mobileNavToggle = document.querySelector('.dashboard-mobile-nav');
    const dashboardNav = document.querySelector('.dashboard-nav');
    const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavMenu = document.querySelector('.mobile-nav-menu.dashboard-mobile-nav');
    const mobileNavClose = document.querySelector('.mobile-nav-close');
    
    // Mobile sidebar toggle
    if (mobileNavToggle && mobileNavMenu) {
        mobileNavToggle.addEventListener('click', function() {
            // Toggle mobile menu and overlay
            mobileNavMenu.classList.toggle('show');
            if (mobileNavOverlay) {
                mobileNavOverlay.classList.toggle('show');
            }
            
            // Prevent body scroll when sidebar is open
            document.body.style.overflow = mobileNavMenu.classList.contains('show') ? 'hidden' : '';
        });
    }
    
    // Close sidebar when clicking overlay
    if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener('click', function() {
            if (mobileNavMenu) {
                mobileNavMenu.classList.remove('show');
            }
            mobileNavOverlay.classList.remove('show');
            document.body.style.overflow = '';
        });
    }
    
    // Close sidebar when clicking close button
    if (mobileNavClose) {
        mobileNavClose.addEventListener('click', function() {
            if (mobileNavMenu) {
                mobileNavMenu.classList.remove('show');
            }
            if (mobileNavOverlay) {
                mobileNavOverlay.classList.remove('show');
            }
            document.body.style.overflow = '';
        });
    }
    
    // Close sidebar when clicking outside on mobile
    document.addEventListener('click', function(event) {
        if (window.innerWidth <= 768) {
            const isClickInsideNav = mobileNavMenu && mobileNavMenu.contains(event.target);
            const isClickOnToggle = mobileNavToggle && mobileNavToggle.contains(event.target);
            
            if (!isClickInsideNav && !isClickOnToggle && mobileNavMenu && mobileNavMenu.classList.contains('show')) {
                mobileNavMenu.classList.remove('show');
                if (mobileNavOverlay) {
                    mobileNavOverlay.classList.remove('show');
                }
                document.body.style.overflow = '';
            }
        }
    });
    
    // Handle window resize
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768) {
            // Reset sidebar state on larger screens
            if (mobileNavMenu) {
                mobileNavMenu.classList.remove('show');
            }
            if (mobileNavOverlay) {
                mobileNavOverlay.classList.remove('show');
            }
            document.body.style.overflow = '';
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
        
        // Debug: Log navigation links to ensure they're working
        if (href && !href.startsWith('#')) {
            console.log('Navigation link found:', href);
        }
    });
    
    // Smooth scrolling for anchor links only
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    targetElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                    
                    // Close mobile menu if open
                    if (mobileNavMenu && mobileNavMenu.classList.contains('show')) {
                        mobileNavMenu.classList.remove('show');
                        if (mobileNavOverlay) {
                            mobileNavOverlay.classList.remove('show');
                        }
                        document.body.style.overflow = '';
                    }
                }
            });
        }
    });
    
    // Add hover effects for desktop navigation items
    if (window.innerWidth > 768) {
        navLinks.forEach(link => {
            link.addEventListener('mouseenter', function() {
                this.style.transform = 'translateX(5px)';
            });
            
            link.addEventListener('mouseleave', function() {
                this.style.transform = 'translateX(0)';
            });
        });
    }
    
    // Initialize tooltips for navigation items
    navLinks.forEach(link => {
        const title = link.querySelector('span');
        if (title) {
            link.setAttribute('title', title.textContent);
        }
    });
    
    // Add keyboard navigation support
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            if (mobileNavMenu && mobileNavMenu.classList.contains('show')) {
                mobileNavMenu.classList.remove('show');
                if (mobileNavOverlay) {
                    mobileNavOverlay.classList.remove('show');
                }
                document.body.style.overflow = '';
            }
        }
    });
    
    // Debounce resize events for better performance
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function() {
            // Handle resize logic here if needed
        }, 250);
    });
}); 