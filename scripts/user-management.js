// User Management JavaScript
let allUsers = [];
let filteredUsers = [];
let currentPage = 1;
let usersPerPage = 10;
let currentUserId = null;

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadUsers();
    setupEventListeners();
});

// Check authentication
async function checkAuth() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser || currentUser.role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(applyFilters, 300));

    // Filter selects
    document.getElementById('roleFilter').addEventListener('change', applyFilters);
    document.getElementById('statusFilter').addEventListener('change', applyFilters);

    // Modal close events
    window.addEventListener('click', function(event) {
        const deleteModal = document.getElementById('deleteModal');
        const passwordModal = document.getElementById('passwordModal');
        
        if (event.target === deleteModal) {
            closeDeleteModal();
        }
        if (event.target === passwordModal) {
            closePasswordModal();
        }
    });
}

// Load users from API
async function loadUsers() {
    try {
        showLoading();
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load users');
        }

        allUsers = await response.json();
        filteredUsers = [...allUsers];
        
        updateStatistics();
        displayUsers();
    } catch (error) {
        console.error('Error loading users:', error);
        showError('Failed to load users. Please try again.');
    }
}

// Update statistics
function updateStatistics() {
    const students = allUsers.filter(user => user.role === 'student').length;
    const psychologists = allUsers.filter(user => user.role === 'psychologist').length;
    const admins = allUsers.filter(user => user.role === 'admin').length;
    const total = allUsers.length;

    document.getElementById('totalStudents').textContent = students;
    document.getElementById('totalPsychologists').textContent = psychologists;
    document.getElementById('totalAdmins').textContent = admins;
    document.getElementById('totalUsers').textContent = total;
    
    // Update overview section
    const totalUsersOverview = document.getElementById('totalUsersOverview');
    if (totalUsersOverview) {
        totalUsersOverview.textContent = total;
    }
}

// Apply filters
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;

    filteredUsers = allUsers.filter(user => {
        const matchesSearch = !searchTerm || 
            user.firstName.toLowerCase().includes(searchTerm) ||
            user.lastName.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm);

        const matchesRole = !roleFilter || user.role === roleFilter;
        
        const matchesStatus = !statusFilter || 
            (statusFilter === 'verified' && user.isVerified) ||
            (statusFilter === 'pending' && !user.isVerified);

        return matchesSearch && matchesRole && matchesStatus;
    });

    currentPage = 1;
    displayUsers();
}

// Display users in table
function displayUsers() {
    const container = document.getElementById('usersTableContainer');
    
    if (filteredUsers.length === 0) {
        container.innerHTML = `
            <div class="no-users">
                <i class="fas fa-users"></i>
                <h3>No users found</h3>
                <p>Try adjusting your search criteria</p>
            </div>
        `;
        return;
    }

    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    const pageUsers = filteredUsers.slice(startIndex, endIndex);

    let tableHTML = `
        <table class="users-table">
            <thead>
                <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Institution</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    pageUsers.forEach(user => {
        const fullName = `${user.firstName} ${user.lastName}`;
        const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;
        const lastLogin = user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never';
        const institution = user.institution || user.license || 'N/A';
        
        tableHTML += `
            <tr>
                <td>
                    <div class="user-info">
                        <div class="user-avatar">${initials}</div>
                        <div class="user-details">
                            <h4>${fullName}</h4>
                            <p>${user.email}</p>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="role-badge role-${user.role}">${user.role}</span>
                </td>
                <td>${institution}</td>
                <td>
                    <span class="status-badge status-${user.isVerified ? 'verified' : 'pending'}">
                        ${user.isVerified ? 'Verified' : 'Pending'}
                    </span>
                </td>
                <td>${lastLogin}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-warning btn-sm" onclick="openPasswordModal(${user.id})">
                            <i class="fas fa-key"></i>
                            Change Password
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="openDeleteModal(${user.id})">
                            <i class="fas fa-trash"></i>
                            Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    // Add pagination
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    if (totalPages > 1) {
        tableHTML += createPagination(totalPages);
    }

    container.innerHTML = tableHTML;
}

// Create pagination
function createPagination(totalPages) {
    let paginationHTML = '<div class="pagination">';
    
    // Previous button
    paginationHTML += `
        <button ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">
            <i class="fas fa-chevron-left"></i>
        </button>
    `;

    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        paginationHTML += `<button onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span>...</span>`;
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button class="${i === currentPage ? 'current-page' : ''}" onclick="changePage(${i})">
                ${i}
            </button>
        `;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span>...</span>`;
        }
        paginationHTML += `<button onclick="changePage(${totalPages})">${totalPages}</button>`;
    }

    // Next button
    paginationHTML += `
        <button ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">
            <i class="fas fa-chevron-right"></i>
        </button>
    `;

    paginationHTML += '</div>';
    return paginationHTML;
}

// Change page
function changePage(page) {
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        displayUsers();
    }
}

// Show loading state
function showLoading() {
    document.getElementById('usersTableContainer').innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading users...</p>
        </div>
    `;
}

// Show error message
function showError(message) {
    document.getElementById('usersTableContainer').innerHTML = `
        <div class="no-users">
            <i class="fas fa-exclamation-triangle"></i>
            <h3>Error</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadUsers()">Retry</button>
        </div>
    `;
}

// Refresh users
function refreshUsers() {
    loadUsers();
}

// Open delete modal
function openDeleteModal(userId) {
    const user = allUsers.find(u => u.id === userId);
    if (!user) return;

    currentUserId = userId;
    
    document.getElementById('deleteUserInfo').innerHTML = `
        <div class="user-info">
            <div class="user-avatar">${user.firstName.charAt(0)}${user.lastName.charAt(0)}</div>
            <div class="user-details">
                <h4>${user.firstName} ${user.lastName}</h4>
                <p>${user.email}</p>
                <p><strong>Role:</strong> ${user.role}</p>
            </div>
        </div>
    `;
    
    document.getElementById('deleteModal').style.display = 'block';
}

// Close delete modal
function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
    currentUserId = null;
}

// Confirm delete
async function confirmDelete() {
    if (!currentUserId) return;

    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/users/${currentUserId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to delete user');
        }

        closeDeleteModal();
        showSuccess('User deleted successfully');
        loadUsers(); // Reload users
    } catch (error) {
        console.error('Error deleting user:', error);
        showError('Failed to delete user: ' + error.message);
    }
}

// Open password modal
function openPasswordModal(userId) {
    const user = allUsers.find(u => u.id === userId);
    if (!user) return;

    currentUserId = userId;
    
    document.getElementById('passwordUserInfo').innerHTML = `
        <div class="user-info">
            <div class="user-avatar">${user.firstName.charAt(0)}${user.lastName.charAt(0)}</div>
            <div class="user-details">
                <h4>${user.firstName} ${user.lastName}</h4>
                <p>${user.email}</p>
                <p><strong>Role:</strong> ${user.role}</p>
            </div>
        </div>
    `;
    
    // Clear password fields
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    
    document.getElementById('passwordModal').style.display = 'block';
}

// Close password modal
function closePasswordModal() {
    document.getElementById('passwordModal').style.display = 'none';
    currentUserId = null;
}

// Confirm password change
async function confirmPasswordChange() {
    if (!currentUserId) return;

    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!newPassword || newPassword.length < 6) {
        showError('Password must be at least 6 characters long');
        return;
    }

    if (newPassword !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }

    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/users/${currentUserId}/password`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ newPassword })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to change password');
        }

        closePasswordModal();
        showSuccess('Password changed successfully');
    } catch (error) {
        console.error('Error changing password:', error);
        showError('Failed to change password: ' + error.message);
    }
}

// Show success message
function showSuccess(message) {
    // Create a temporary success message
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #27ae60;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 1001;
        font-weight: 600;
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);

    setTimeout(() => {
        document.body.removeChild(successDiv);
    }, 3000);
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Logout function
function logout() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    window.location.href = 'login.html';
}
