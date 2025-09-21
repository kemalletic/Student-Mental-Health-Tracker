// Auth.js - Handles authentication functionality
document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
    
    // Only redirect if on login or register page
    const isAuthPage = window.location.pathname.endsWith('login.html') || 
                      window.location.pathname.endsWith('register.html');
    
    if (isAuthPage) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (currentUser) {
            redirectToDashboard(currentUser.role);
        }
    }

    // Handle login form submission
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Handle registration form submission
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

// Handle login
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Login failed');
        }

        // Show success message
        showSuccess('Login successful! Redirecting...');

        // Store current user and token in localStorage
        localStorage.setItem('currentUser', JSON.stringify(data.user));
        localStorage.setItem('authToken', data.token);
        
        // Redirect after a short delay
        setTimeout(() => {
            redirectToDashboard(data.user.role);
        }, 1500);
    } catch (error) {
        showError(error.message);
    }
}

// Handle registration
async function handleRegister(event) {
    event.preventDefault();
    
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const institution = document.getElementById('institution').value;
    const studentId = document.getElementById('studentId').value;
    
    // Validate passwords match
    if (password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }
    
    // Validate password strength
    if (!isPasswordStrong(password)) {
        showError('Password must be at least 8 characters long and contain at least one number and one special character');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:5000/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                firstName,
                lastName,
        email,
        password,
                role: 'student',
        institution,
                studentId
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Registration failed');
        }

        // Show success message
        showSuccess('Registration successful! Redirecting to dashboard...');
    
        // Store current user and token in localStorage
        localStorage.setItem('currentUser', JSON.stringify(data.user));
        localStorage.setItem('authToken', data.token);
    
        // Redirect after a short delay
        setTimeout(() => {
            redirectToDashboard('student');
        }, 1500);
    } catch (error) {
        showError(error.message);
    }
}

// Check password strength
function isPasswordStrong(password) {
    const minLength = 8;
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return password.length >= minLength && hasNumber && hasSpecialChar;
}

// Redirect to appropriate dashboard based on role
function redirectToDashboard(role) {
    switch (role) {
        case 'student':
            window.location.href = 'student-dashboard.html';
            break;
        case 'psychologist':
            window.location.href = 'psychologist-dashboard.html';
            break;
        case 'admin':
            window.location.href = 'admin-dashboard.html';
            break;
        default:
            console.error('Invalid role');
    }
}

// Show error message
function showError(message) {
    const errorElement = document.querySelector('.error-message');
    const successElement = document.querySelector('.success-message');
    
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
        successElement.style.display = 'none';
        
        // Hide error after 5 seconds
        setTimeout(() => {
            errorElement.style.display = 'none';
        }, 5000);
    } else {
        alert(message); // Fallback if error element not found
    }
}

// Show success message
function showSuccess(message) {
    const successElement = document.querySelector('.success-message');
    const errorElement = document.querySelector('.error-message');
    
    if (successElement) {
        successElement.textContent = message;
        successElement.style.display = 'block';
        errorElement.style.display = 'none';
    }
}

// Logout function
function logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
    window.location.href = 'login.html';
}

function registerUser(userData) {
    // Get existing users or initialize empty array
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    // Check if email already exists
    if (users.some(user => user.email === userData.email)) {
        throw new Error('Email already registered');
    }

    // Set default role as student
    const newUser = {
        ...userData,
        role: 'student',
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };

    // Add new user
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    return newUser;
}

// Check if JWT token is valid
function isTokenValid() {
    const token = localStorage.getItem('authToken');
    if (!token) return false;
    
    try {
        // Decode the JWT token to check expiration
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Date.now() / 1000;
        
        return payload.exp > currentTime;
    } catch (error) {
        console.error('Error checking token validity:', error);
        return false;
    }
}

// Handle token expiration
function handleTokenExpiration() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    showError('Your session has expired. Please log in again.');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 2000);
}

// Add token validation to API calls
async function makeAuthenticatedRequest(url, options = {}) {
    let token = localStorage.getItem('authToken');
    
    if (!token) {
        handleTokenExpiration();
        return null;
    }
    
    // Check if token needs refresh
    if (shouldRefreshToken()) {
        const refreshed = await refreshToken();
        if (!refreshed) {
            handleTokenExpiration();
            return null;
        }
        token = localStorage.getItem('authToken'); // Get the new token
    }
    
    if (!isTokenValid()) {
        handleTokenExpiration();
        return null;
    }
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };
    
    const response = await fetch(url, { ...defaultOptions, ...options });
    
    if (response.status === 401 || response.status === 403) {
        // Try to refresh token once more
        const refreshed = await refreshToken();
        if (!refreshed) {
            handleTokenExpiration();
            return null;
        }
        
        // Retry the request with new token
        const newToken = localStorage.getItem('authToken');
        const retryOptions = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${newToken}`
            }
        };
        
        const retryResponse = await fetch(url, retryOptions);
        if (retryResponse.status === 401 || retryResponse.status === 403) {
            handleTokenExpiration();
            return null;
        }
        
        return retryResponse;
    }
    
    return response;
}

// Refresh JWT token
async function refreshToken() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || !currentUser.id) {
        return false;
    }

    try {
        const response = await fetch('http://localhost:5000/api/auth/refresh-token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: currentUser.id
            })
        });

        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            return true;
        } else {
            return false;
        }
    } catch (error) {
        console.error('Error refreshing token:', error);
        return false;
    }
}

// Check if token needs refresh (refresh if expires within 1 hour)
function shouldRefreshToken() {
    const token = localStorage.getItem('authToken');
    if (!token) return false;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Date.now() / 1000;
        const oneHour = 60 * 60; // 1 hour in seconds
        
        return payload.exp - currentTime < oneHour;
    } catch (error) {
        return false;
    }
}

// Check authentication status on page load
function checkAuthStatus() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const token = localStorage.getItem('authToken');
    
    if (!currentUser || !token) {
        // No user or token, redirect to login only if not on auth pages
        if (!window.location.pathname.includes('login.html') && !window.location.pathname.includes('register.html') && !window.location.pathname.includes('index.html')) {
            window.location.href = 'login.html';
        }
        return;
    }
    
    // Check if token is valid
    if (!isTokenValid()) {
        // Token is expired, clear storage and redirect to login
        localStorage.removeItem('currentUser');
        localStorage.removeItem('authToken');
        if (!window.location.pathname.includes('login.html') && !window.location.pathname.includes('register.html')) {
            window.location.href = 'login.html';
        }
        return;
    }
    
    // If we have a valid token and are on auth pages, redirect to appropriate dashboard
    const isAuthPage = window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html');
    if (isAuthPage && currentUser && token) {
        redirectToDashboard(currentUser.role);
    }
} 