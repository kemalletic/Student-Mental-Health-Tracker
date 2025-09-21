class PsychologistAppointmentsManager {
    constructor() {
        this.appointments = [];
        this.patients = [];
        this.currentUser = null;
        this.init();
    }

    async init() {
        try {
            // Check authentication
            this.currentUser = await this.checkAuth();
            
            if (!this.currentUser) {
                window.location.href = 'login.html';
                return;
            }
            
            if (this.currentUser.role !== 'psychologist') {
                alert('Access denied. Psychologist account required.');
                window.location.href = 'login.html';
                return;
            }

            // Load patients first, then appointments
            await this.loadPatients();
            await this.loadAppointments();

            // Set up event listeners
            this.setupEventListeners();

            // Set default date to today
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('appointmentDate').value = today;

            // Set default time to next hour
            const now = new Date();
            const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
            document.getElementById('appointmentTime').value = nextHour.toTimeString().slice(0, 5);

            // Check if location is set to video_call and show meeting link field
            this.toggleMeetingLinkField();

        } catch (error) {
            console.error('Error initializing appointments manager:', error);
            this.showError('Failed to initialize appointments manager');
        }
    }

    async checkAuth() {
        // Use the same authentication system as psychologist dashboard
        const currentUser = localStorage.getItem('currentUser');
        
        if (!currentUser) {
            return null;
        }

        try {
            const userData = JSON.parse(currentUser);
            return userData;
        } catch (error) {
            console.error('Error parsing currentUser:', error);
            return null;
        }
    }

    async loadPatients() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/psychologist/patients`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.patients = await response.json();
                this.populatePatientSelect();
                this.updatePatientStats();
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                console.error('Failed to load patients:', errorData);
                this.showError(`Failed to load patients: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error loading patients:', error);
            this.showError(`Failed to load patients: ${error.message}`);
        }
    }

    async loadAppointments() {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/psychologist`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.appointments = await response.json();
                this.renderAppointments();
                this.updateStats();
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                console.error('Failed to load appointments:', errorData);
                this.showError(`Failed to load appointments: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error loading appointments:', error);
            this.showError(`Failed to load appointments: ${error.message}`);
        }
    }

    populatePatientSelect() {
        const patientSelect = document.getElementById('patientSelect');
        patientSelect.innerHTML = '<option value="">Select Patient</option>';
        
        this.patients.forEach(patient => {
            const option = document.createElement('option');
            option.value = patient.id;
            option.textContent = `${patient.firstName} ${patient.lastName}`;
            patientSelect.appendChild(option);
        });
    }

    updatePatientStats() {
        const totalPatients = this.patients.length;
        document.getElementById('totalPatients').textContent = totalPatients;
    }

    updateStats() {
        const scheduled = this.appointments.filter(a => a.status === 'scheduled').length;
        const completed = this.appointments.filter(a => a.status === 'completed').length;
        const cancelled = this.appointments.filter(a => a.status === 'cancelled').length;

        document.getElementById('scheduledCount').textContent = scheduled;
        document.getElementById('completedCount').textContent = completed;
        document.getElementById('cancelledCount').textContent = cancelled;
    }

    renderAppointments() {
        const appointmentsList = document.getElementById('appointmentsList');
        const statusFilter = document.getElementById('statusFilter').value;
        const dateFilter = document.getElementById('dateFilter').value;

        let filteredAppointments = this.appointments;

        // Apply status filter
        if (statusFilter !== 'all') {
            filteredAppointments = filteredAppointments.filter(a => a.status === statusFilter);
        }

        // Apply date filter
        if (dateFilter !== 'all') {
            const today = new Date();
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

            filteredAppointments = filteredAppointments.filter(appointment => {
                const appointmentDate = new Date(appointment.date);
                
                switch (dateFilter) {
                    case 'today':
                        return appointmentDate.toDateString() === today.toDateString();
                    case 'week':
                        return appointmentDate >= startOfWeek;
                    case 'month':
                        return appointmentDate >= startOfMonth;
                    default:
                        return true;
                }
            });
        }

        // Sort by date and time
        filteredAppointments.sort((a, b) => {
            const dateA = new Date(`${a.date}T${a.time}`);
            const dateB = new Date(`${b.date}T${b.time}`);
            return dateA - dateB;
        });

        if (filteredAppointments.length === 0) {
            appointmentsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <h3>No Appointments Found</h3>
                    <p>No appointments match your current filters.</p>
                </div>
            `;
            return;
        }

        let appointmentsHTML = '';
        filteredAppointments.forEach(appointment => {
            const patient = this.patients.find(p => p.id === appointment.studentId);
            const patientName = patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown Patient';
            const patientInitials = patient ? `${patient.firstName[0]}${patient.lastName[0]}` : '??';
            


            appointmentsHTML += `
                <div class="appointment-item ${appointment.status}">
                    <div class="appointment-header">
                        <div class="patient-info">
                            <div class="patient-avatar">${patientInitials}</div>
                            <div class="patient-details">
                                <h3>${patientName}</h3>
                                <p>${appointment.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                            </div>
                        </div>
                        <div class="appointment-status status-${appointment.status}">
                            ${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                        </div>
                    </div>
                    
                                         <div class="appointment-details">
                         <div class="detail-item">
                             <i class="fas fa-calendar"></i>
                             <span>${this.formatDate(appointment.date)}</span>
                         </div>
                         <div class="detail-item">
                             <i class="fas fa-clock"></i>
                             <span>${this.formatTime(appointment.time)}</span>
                         </div>
                         <div class="detail-item">
                             <i class="fas fa-hourglass-half"></i>
                             <span>${appointment.duration} minutes</span>
                         </div>
                         <div class="detail-item">
                             <i class="fas fa-map-marker-alt"></i>
                             <span>${this.formatLocation(appointment.location)}</span>
                         </div>
                     </div>
                     
                     ${appointment.meetingLink ? `
                         <div class="meeting-link">
                             <div class="detail-item">
                                 <i class="fas fa-video"></i>
                                 <span>Google Meet Link:</span>
                                 <a href="${appointment.meetingLink}" target="_blank" class="meeting-link-btn">
                                     <i class="fas fa-external-link-alt"></i>
                                     Join Meeting
                                 </a>
                             </div>
                         </div>
                     ` : ''}
                    
                    ${appointment.notes ? `
                        <div class="appointment-notes">
                            <p><strong>Notes:</strong> ${appointment.notes}</p>
                        </div>
                    ` : ''}
                    
                    <div class="appointment-actions">
                        ${this.getActionButtons(appointment)}
                    </div>
                </div>
            `;
        });

        appointmentsList.innerHTML = appointmentsHTML;
    }

    getActionButtons(appointment) {
        const buttons = [];

        if (appointment.status === 'scheduled') {
            buttons.push(`
                <button class="btn-action btn-complete" onclick="appointmentsManager.completeAppointment(${appointment.id})">
                    <i class="fas fa-check"></i> Complete
                </button>
            `);
            buttons.push(`
                <button class="btn-action btn-reschedule" onclick="appointmentsManager.rescheduleAppointment(${appointment.id})">
                    <i class="fas fa-clock"></i> Reschedule
                </button>
            `);
            buttons.push(`
                <button class="btn-action btn-cancel" onclick="appointmentsManager.cancelAppointment(${appointment.id})">
                    <i class="fas fa-times"></i> Cancel
                </button>
            `);
        }

        return buttons.join('');
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatTime(timeString) {
        const [hours, minutes] = timeString.split(':');
        const date = new Date();
        date.setHours(parseInt(hours), parseInt(minutes));
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    }

    formatLocation(location) {
        const locationMap = {
            'video_call': 'Video Call',
            'in_person': 'In Person',
            'phone_call': 'Phone Call'
        };
        return locationMap[location] || location;
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('scheduleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.scheduleAppointment();
        });

        // Location change - show/hide meeting link field
        document.getElementById('appointmentLocation').addEventListener('change', () => {
            this.toggleMeetingLinkField();
        });

        // Filters
        document.getElementById('statusFilter').addEventListener('change', () => {
            this.renderAppointments();
        });

        document.getElementById('dateFilter').addEventListener('change', () => {
            this.renderAppointments();
        });
    }

    toggleMeetingLinkField() {
        const locationSelect = document.getElementById('appointmentLocation');
        const meetingLinkGroup = document.getElementById('meetingLinkGroup');
        
        if (locationSelect.value === 'video_call') {
            meetingLinkGroup.style.display = 'block';
        } else {
            meetingLinkGroup.style.display = 'none';
            document.getElementById('appointmentMeetingLink').value = '';
        }
    }

    async scheduleAppointment() {
        const formData = {
            patientId: document.getElementById('patientSelect').value,
            date: document.getElementById('appointmentDate').value,
            time: document.getElementById('appointmentTime').value,
            duration: parseInt(document.getElementById('appointmentDuration').value),
            type: document.getElementById('appointmentType').value,
            location: document.getElementById('appointmentLocation').value,
            meetingLink: document.getElementById('appointmentMeetingLink').value,
            notes: document.getElementById('appointmentNotes').value
        };

        // Validate required fields
        if (!formData.patientId || !formData.date || !formData.time) {
            this.showError('Please fill in all required fields');
            return;
        }

        try {
            console.log('Sending appointment data:', formData);
            console.log('Meeting link value:', formData.meetingLink);
            console.log('Meeting link type:', typeof formData.meetingLink);
            
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const result = await response.json();
                this.showSuccess('Appointment scheduled successfully!');
                this.resetForm();
                await this.loadAppointments();
            } else {
                const error = await response.json();
                this.showError(error.error || 'Failed to schedule appointment');
            }
        } catch (error) {
            console.error('Error scheduling appointment:', error);
            this.showError('Failed to schedule appointment');
        }
    }

    async completeAppointment(appointmentId) {
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/complete`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.showSuccess('Appointment marked as completed!');
                await this.loadAppointments();
            } else {
                this.showError('Failed to complete appointment');
            }
        } catch (error) {
            console.error('Error completing appointment:', error);
            this.showError('Failed to complete appointment');
        }
    }

    async cancelAppointment(appointmentId) {
        if (!confirm('Are you sure you want to cancel this appointment?')) {
            return;
        }

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/cancel`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.showSuccess('Appointment cancelled successfully!');
                await this.loadAppointments();
            } else {
                this.showError('Failed to cancel appointment');
            }
        } catch (error) {
            console.error('Error cancelling appointment:', error);
            this.showError('Failed to cancel appointment');
        }
    }

    async rescheduleAppointment(appointmentId) {
        const appointment = this.appointments.find(a => a.id === appointmentId);
        if (!appointment) {
            this.showError('Appointment not found');
            return;
        }

        // Create and show reschedule modal
        this.showRescheduleModal(appointment);
    }

    showRescheduleModal(appointment) {
        // Remove existing modal if any
        const existingModal = document.getElementById('rescheduleModal');
        if (existingModal) {
            existingModal.remove();
        }

        const modal = document.createElement('div');
        modal.id = 'rescheduleModal';
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Reschedule Appointment</h3>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="current-appointment-info">
                        <h4>Current Appointment</h4>
                        <p><strong>Patient:</strong> ${this.getPatientName(appointment.studentId)}</p>
                        <p><strong>Date:</strong> ${this.formatDate(appointment.date)}</p>
                        <p><strong>Time:</strong> ${this.formatTime(appointment.time)}</p>
                        <p><strong>Duration:</strong> ${appointment.duration} minutes</p>
                    </div>
                    
                    <form id="rescheduleForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="rescheduleDate">New Date</label>
                                <input type="date" id="rescheduleDate" required>
                            </div>
                            <div class="form-group">
                                <label for="rescheduleTime">New Time</label>
                                <input type="time" id="rescheduleTime" required>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="rescheduleDuration">Duration (minutes)</label>
                            <select id="rescheduleDuration" required>
                                <option value="30" ${appointment.duration === 30 ? 'selected' : ''}>30 minutes</option>
                                <option value="45" ${appointment.duration === 45 ? 'selected' : ''}>45 minutes</option>
                                <option value="60" ${appointment.duration === 60 ? 'selected' : ''}>60 minutes</option>
                                <option value="90" ${appointment.duration === 90 ? 'selected' : ''}>90 minutes</option>
                                <option value="120" ${appointment.duration === 120 ? 'selected' : ''}>120 minutes</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="rescheduleNotes">Notes (Optional)</label>
                            <textarea id="rescheduleNotes" rows="3" placeholder="Any additional notes...">${appointment.notes || ''}</textarea>
                        </div>
                        
                        <div class="modal-actions">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">
                                Cancel
                            </button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-calendar-check"></i>
                                Reschedule
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Set default values
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('rescheduleDate').value = today;
        
        const now = new Date();
        const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
        document.getElementById('rescheduleTime').value = nextHour.toTimeString().slice(0, 5);

        // Handle form submission
        document.getElementById('rescheduleForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.submitReschedule(appointment.id);
        });
    }

    async submitReschedule(appointmentId) {
        try {
            const formData = {
                date: document.getElementById('rescheduleDate').value,
                time: document.getElementById('rescheduleTime').value,
                duration: parseInt(document.getElementById('rescheduleDuration').value),
                notes: document.getElementById('rescheduleNotes').value
            };

            console.log('Frontend reschedule request:', {
                appointmentId,
                formData,
                url: `${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/reschedule`
            });

            const response = await fetch(`${API_CONFIG.BASE_URL}/api/appointments/${appointmentId}/reschedule`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            console.log('Reschedule response status:', response.status);
            console.log('Reschedule response ok:', response.ok);

            if (response.ok) {
                this.showSuccess('Appointment rescheduled successfully!');
                document.getElementById('rescheduleModal').remove();
                await this.loadAppointments();
            } else {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                console.error('Reschedule error response:', errorData);
                this.showError(`Failed to reschedule appointment: ${errorData.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error rescheduling appointment:', error);
            this.showError('Failed to reschedule appointment');
        }
    }

    getPatientName(studentId) {
        const patient = this.patients.find(p => p.id === studentId);
        return patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown Patient';
    }

    resetForm() {
        document.getElementById('scheduleForm').reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('appointmentDate').value = today;
        
        // Set default time to next hour
        const now = new Date();
        const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
        document.getElementById('appointmentTime').value = nextHour.toTimeString().slice(0, 5);
        
        // Hide meeting link field and clear it
        document.getElementById('meetingLinkGroup').style.display = 'none';
        document.getElementById('appointmentMeetingLink').value = '';
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // Remove any existing notifications to prevent overlap
        const existingNotifications = document.querySelectorAll('.notification-toast');
        existingNotifications.forEach(notif => notif.remove());
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification-toast notification-${type}`;
        
        // Calculate viewport dimensions
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Determine positioning based on screen size
        let topPosition = '20px';
        let rightPosition = '20px';
        let leftPosition = 'auto';
        let maxWidth = '300px';
        let width = 'auto';
        
        // Mobile responsive adjustments
        if (viewportWidth <= 768) {
            topPosition = '10px';
            rightPosition = '10px';
            leftPosition = '10px';
            maxWidth = 'none';
            width = 'calc(100% - 20px)';
        } else if (viewportWidth <= 480) {
            topPosition = '5px';
            rightPosition = '5px';
            leftPosition = '5px';
            maxWidth = 'none';
            width = 'calc(100% - 10px)';
        }
        
        notification.style.cssText = `
            position: fixed;
            top: ${topPosition};
            right: ${rightPosition};
            left: ${leftPosition};
            width: ${width};
            max-width: ${maxWidth};
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            word-wrap: break-word;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideInFromRight 0.3s ease-out;
            box-sizing: border-box;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        `;
        
        // Set background color based on type
        switch (type) {
            case 'success':
                notification.style.backgroundColor = '#28a745';
                notification.innerHTML = `<i class="fas fa-check-circle"></i><span>${message}</span>`;
                break;
            case 'error':
                notification.style.backgroundColor = '#dc3545';
                notification.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${message}</span>`;
                break;
            case 'warning':
                notification.style.backgroundColor = '#ffc107';
                notification.style.color = '#333';
                notification.innerHTML = `<i class="fas fa-exclamation-triangle"></i><span>${message}</span>`;
                break;
            default:
                notification.style.backgroundColor = '#17a2b8';
                notification.innerHTML = `<i class="fas fa-info-circle"></i><span>${message}</span>`;
        }
        
        document.body.appendChild(notification);
        
        // Add animation styles if not already present
        if (!document.querySelector('#notification-animation-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-animation-styles';
            style.textContent = `
                @keyframes slideInFromRight {
                    from { 
                        transform: translateX(100%); 
                        opacity: 0; 
                    }
                    to { 
                        transform: translateX(0); 
                        opacity: 1; 
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Remove notification after appropriate time
        const duration = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideInFromRight 0.3s ease-out reverse';
                setTimeout(() => {
                    notification.remove();
                }, 300);
            }
        }, duration);
    }
}

// Global function for modal (placeholder)
function openScheduleModal() {
    // This could be expanded to show a modal instead of using the sidebar
    console.log('Schedule modal would open here');
}

// Initialize when DOM is loaded
let appointmentsManager;
document.addEventListener('DOMContentLoaded', () => {
    appointmentsManager = new PsychologistAppointmentsManager();
});

// Add notification styles (updated for responsive design)
const style = document.createElement('style');
style.textContent = `
    /* Notification styles are now handled by the showNotification method */
    /* This ensures consistent responsive behavior across all pages */

    /* Modal Styles */
    .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        animation: fadeIn 0.3s ease;
    }

    .modal-content {
        background: white;
        border-radius: 20px;
        padding: 2rem;
        max-width: 600px;
        width: 90%;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        animation: slideUp 0.3s ease;
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        padding-bottom: 1rem;
        border-bottom: 2px solid #f7fafc;
    }

    .modal-header h3 {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 700;
        color: #2d3748;
    }

    .modal-close {
        background: none;
        border: none;
        font-size: 1.5rem;
        color: #718096;
        cursor: pointer;
        padding: 0.5rem;
        border-radius: 50%;
        transition: all 0.2s ease;
    }

    .modal-close:hover {
        background: #f7fafc;
        color: #2d3748;
    }

    .current-appointment-info {
        background: #f8fafc;
        padding: 1rem;
        border-radius: 10px;
        margin-bottom: 1.5rem;
        border-left: 4px solid #667eea;
    }

    .current-appointment-info h4 {
        margin: 0 0 0.5rem 0;
        color: #2d3748;
        font-size: 1.1rem;
    }

    .current-appointment-info p {
        margin: 0.25rem 0;
        color: #4a5568;
        font-size: 0.9rem;
    }

    .modal-actions {
        display: flex;
        gap: 1rem;
        justify-content: flex-end;
        margin-top: 2rem;
        padding-top: 1rem;
        border-top: 1px solid #e2e8f0;
    }

    .btn-secondary {
        background: #e2e8f0;
        color: #4a5568;
        border: none;
        padding: 0.75rem 1.5rem;
        border-radius: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
    }

    .btn-secondary:hover {
        background: #cbd5e0;
        transform: translateY(-1px);
    }

    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }

    @keyframes slideUp {
        from {
            transform: translateY(20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);
