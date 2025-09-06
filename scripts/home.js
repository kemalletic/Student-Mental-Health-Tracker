document.addEventListener('DOMContentLoaded', function() {
    console.log('Home.js loaded');
    
    // Ensure all content is visible by default - more comprehensive
    const elementsToShow = [
        '.hero-text', '.hero-visual', '.hero-title', '.hero-description', '.hero-buttons',
        '.floating-elements', '.features', '.about', '.testimonials', '.contact',
        '[data-aos]', '.hero-content', '.hero-bg-shapes', '.shape'
    ];
    
    elementsToShow.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            el.style.opacity = '1';
            el.style.visibility = 'visible';
            // Don't override transform for floating elements to preserve animations
            if (!el.classList.contains('floating-element')) {
                el.style.transform = 'none';
            }
        });
    });
    
    // Handle floating elements separately to preserve their animations
    document.querySelectorAll('.floating-element').forEach(el => {
        el.style.opacity = '1';
        el.style.visibility = 'visible';
        // Don't override transform - let the CSS animations work
    });
    
    // Check authentication status
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    console.log('Current user:', currentUser);
    
    const loginBtn = document.querySelector('.login-btn');
    const dashboardBtn = document.getElementById('dashboardBtn'); // Use getElementById to match HTML
    const logoutBtn = document.querySelector('.logout-btn');
    const userGreeting = document.querySelector('.user-greeting');
    
    console.log('Login button:', loginBtn);
    console.log('Dashboard button:', dashboardBtn);
    console.log('Logout button:', logoutBtn);

    // Mobile navigation elements - handled by mobile-nav.js

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    let lastScrollTop = 0;

    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 100) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        
        lastScrollTop = scrollTop;
    });

    // Update navbar based on authentication status
    if (currentUser) {
        console.log('User is logged in, updating navbar...');
        // User is logged in
        loginBtn.style.display = 'none';
        dashboardBtn.style.display = 'flex'; // Use flex to match HTML styling
        logoutBtn.style.display = 'flex'; // Use flex to match HTML styling
        
        if (userGreeting) {
            const fullName = currentUser.firstName && currentUser.lastName ? 
                `${currentUser.firstName} ${currentUser.lastName}` : 'User';
            userGreeting.textContent = `Welcome, ${fullName}!`;
            userGreeting.style.display = 'block';
        }
        
        // Set correct dashboard URL based on user role
        let dashboardUrl;
        switch(currentUser.role) {
            case 'student':
                dashboardUrl = 'student-dashboard.html';
                break;
            case 'psychologist':
                dashboardUrl = 'psychologist-dashboard.html';
                break;
            case 'admin':
                dashboardUrl = 'admin-dashboard.html';
                break;
            default:
                dashboardUrl = 'index.html';
        }
        
        console.log('Dashboard URL set to:', dashboardUrl);
        
        // Update dashboard button href
        if (dashboardBtn) {
            dashboardBtn.href = dashboardUrl;
            console.log('Dashboard button href updated to:', dashboardBtn.href);
        } else {
            console.log('Dashboard button not found!');
        }
        
        // Update mobile navigation
        const mobileLoginBtn = document.getElementById('mobileLoginBtn');
        const mobileDashboardBtn = document.getElementById('mobileDashboardBtn');
        const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        const mobileUserName = document.getElementById('mobileUserName');
        const mobileUserRole = document.getElementById('mobileUserRole');
        
        if (mobileLoginBtn) mobileLoginBtn.style.display = 'none';
        if (mobileDashboardBtn) {
            mobileDashboardBtn.style.display = 'block';
            mobileDashboardBtn.href = dashboardUrl; // Set mobile dashboard URL
        }
        if (mobileLogoutBtn) mobileLogoutBtn.style.display = 'block';
        if (mobileUserName) {
            const fullName = currentUser.firstName && currentUser.lastName ? 
                `${currentUser.firstName} ${currentUser.lastName}` : 'User';
            mobileUserName.textContent = fullName;
        }
        if (mobileUserRole) mobileUserRole.textContent = currentUser.role;
        
        // Update footer links
        const footerLoginLink = document.querySelector('.login-link');
        const footerLogoutLink = document.querySelector('.logout-link');
        if (footerLoginLink) footerLoginLink.style.display = 'none';
        if (footerLogoutLink) footerLogoutLink.style.display = 'block';
        
    } else {
        console.log('User is not logged in, updating navbar...');
        // User is not logged in
        loginBtn.style.display = 'flex'; // Use flex to match HTML styling
        dashboardBtn.style.display = 'none';
        logoutBtn.style.display = 'none';
        if (userGreeting) {
            userGreeting.style.display = 'none';
        }
        
        // Update mobile navigation
        const mobileLoginBtn = document.getElementById('mobileLoginBtn');
        const mobileDashboardBtn = document.getElementById('mobileDashboardBtn');
        const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
        const mobileUserName = document.getElementById('mobileUserName');
        const mobileUserRole = document.getElementById('mobileUserRole');
        
        if (mobileLoginBtn) mobileLoginBtn.style.display = 'block';
        if (mobileDashboardBtn) mobileDashboardBtn.style.display = 'none';
        if (mobileLogoutBtn) mobileLogoutBtn.style.display = 'none';
        if (mobileUserName) mobileUserName.textContent = 'Guest';
        if (mobileUserRole) mobileUserRole.textContent = 'Visitor';
        
        // Update footer links
        const footerLoginLink = document.querySelector('.login-link');
        const footerLogoutLink = document.querySelector('.logout-link');
        if (footerLoginLink) footerLoginLink.style.display = 'block';
        if (footerLogoutBtn) footerLogoutLink.style.display = 'none';
    }

    // Handle logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        });
    }

    // Mobile navigation functionality - handled by mobile-nav.js

    // Mobile navigation close functionality - handled by mobile-nav.js

    // Mobile navigation overlay functionality - handled by mobile-nav.js

    // Handle mobile logout
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', function() {
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        });
    }

    // Handle footer logout
    const footerLogoutLink = document.querySelector('.logout-link');
    if (footerLogoutLink) {
        footerLogoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            localStorage.removeItem('currentUser');
            window.location.href = 'index.html';
        });
    }

    // Initialize AOS animations
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 1000,
            easing: 'ease-out-cubic',
            once: true,
            offset: 100
        });
    } else {
        console.warn('AOS library not loaded, animations may not work');
    }
    
    // Force visibility after a short delay to override any AOS settings
    setTimeout(() => {
        elementsToShow.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => {
                el.style.opacity = '1';
                el.style.visibility = 'visible';
                // Don't override transform for floating elements to preserve animations
                if (!el.classList.contains('floating-element')) {
                    el.style.transform = 'none';
                }
            });
        });
        
        // Handle floating elements separately to preserve their animations
        document.querySelectorAll('.floating-element').forEach(el => {
            el.style.opacity = '1';
            el.style.visibility = 'visible';
            // Don't override transform - let the CSS animations work
        });
    }, 100);

    // Handle smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Add animation to features section
    const features = document.querySelectorAll('.feature');
    if (features.length > 0) {
        features.forEach((feature, index) => {
            feature.style.animationDelay = `${index * 0.2}s`;
        });
    }
}); 