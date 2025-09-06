// Chat System JavaScript
let currentUser = null;
let currentConversation = null;
let conversations = [];
let socket = null;
let typingTimeout = null;

// Make currentUser globally accessible for notifications
window.currentUser = currentUser;

// DOM Elements
const conversationsList = document.getElementById('conversationsList');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const chatInputForm = document.getElementById('chatInputForm');
const chatInputContainer = document.getElementById('chatInputContainer');
const chatMessagesHeader = document.getElementById('chatMessagesHeader');
const chatContactName = document.getElementById('chatContactName');
const chatContactStatus = document.getElementById('chatContactStatus');
const chatAvatar = document.getElementById('chatAvatar');
const chatHeaderSubtitle = document.getElementById('chatHeaderSubtitle');
const mobileChatToggle = document.getElementById('mobileChatToggle');
const chatSidebar = document.getElementById('chatSidebar');
const mobileSidebarClose = document.getElementById('mobileSidebarClose');

// Initialize chat system
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== CHAT SYSTEM INITIALIZING ===');
    console.log('Current URL:', window.location.href);
    console.log('Current pathname:', window.location.pathname);
    
    // Check authentication
    checkAuthentication();
    
    // Set up event listeners
    setupEventListeners();
    
    // Initialize Socket.IO
    initializeSocket();
    
    // Initialize notifications
    initializeNotifications();
    
    console.log('=== CHAT SYSTEM INITIALIZATION COMPLETE ===');
});

// Check if user is authenticated
function checkAuthentication() {
    const storedUser = localStorage.getItem('currentUser');
    const authToken = localStorage.getItem('authToken');
    console.log('=== CHAT AUTHENTICATION DEBUG ===');
    console.log('Raw stored user data:', storedUser);
    console.log('Auth token exists:', !!authToken);
    console.log('Auth token preview:', authToken ? authToken.substring(0, 20) + '...' : 'No token');
    console.log('================================');
    
    if (!storedUser) {
        console.warn('No user data found in localStorage');
        showMessage('No user data found. Please log in to access chat features.', 'error');
        // Don't redirect immediately, let user see the message
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
        return;
    }
    
    try {
        currentUser = JSON.parse(storedUser);
        // Update global reference for notifications
        window.currentUser = currentUser;
        console.log('Parsed current user:', currentUser);
        console.log('User ID:', currentUser.id);
        console.log('User role:', currentUser.role);
        console.log('User name:', currentUser.firstName, currentUser.lastName);
        
        // Update user role display
        updateUserRoleDisplay();
        
        // Check if user data is valid
        if (!currentUser.id || !currentUser.role) {
            console.error('Invalid user data - missing id or role');
            console.error('User object:', currentUser);
            showMessage('Invalid user data. Please log in again.', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        // Additional validation - convert to number if it's a string
        const userId = parseInt(currentUser.id);
        if (isNaN(userId) || userId <= 0) {
            console.error('Invalid user ID:', currentUser.id);
            showMessage('Invalid user ID. Please log in again.', 'error');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        // Update the user ID to be a number
        currentUser.id = userId;
        
        // Update UI with user info
        updateUserInfo();
        
        // Load conversations
        loadConversations();
        
        // Check if we should auto-open a specific psychologist chat
        this.checkAutoOpenPsychologist();
        
    } catch (error) {
        console.error('Error parsing user data:', error);
        showMessage('Error loading user data', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
    }
}

// Update user information in the UI
function updateUserInfo() {
    const userNameElements = document.querySelectorAll('#userName, #mobileUserName');
    const userRoleElements = document.querySelectorAll('#userRole, #mobileUserRole');
    
    userNameElements.forEach(element => {
        element.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    });
    
    userRoleElements.forEach(element => {
        element.textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
    });
    
    // Load user info and notifications
    loadUserInfo();
    loadNotifications();
    setupNotificationListeners();
}

// Update user role display based on actual user role
function updateUserRoleDisplay() {
    const userRoleElement = document.getElementById('userRole');
    if (userRoleElement && currentUser) {
        const roleText = currentUser.role === 'psychologist' ? 'Psychologist' : 'Student';
        userRoleElement.textContent = roleText;
        console.log('User role display updated to:', roleText);
    }
}

// Set up event listeners
function setupEventListeners() {
    // Chat input form submission
    chatInputForm.addEventListener('submit', handleMessageSubmit);
    
    // Chat input typing
    chatInput.addEventListener('input', handleTyping);
    
    // Mobile chat toggle
    if (mobileChatToggle) {
        mobileChatToggle.addEventListener('click', toggleMobileChat);
        console.log('✅ Mobile chat toggle button initialized');
    } else {
        console.error('❌ Mobile chat toggle button not found!');
    }
    
    // Mobile sidebar close button
    if (mobileSidebarClose) {
        mobileSidebarClose.addEventListener('click', closeMobileSidebar);
    }
    
    // Auto-resize textarea
    chatInput.addEventListener('input', autoResizeTextarea);
    
    // Mobile responsive event listeners
    window.addEventListener('resize', handleWindowResize);
    
    // Close mobile sidebar when clicking outside
    document.addEventListener('click', function(event) {
        if (window.innerWidth <= 768 && 
            chatSidebar.classList.contains('mobile-open') && 
            !chatSidebar.contains(event.target) && 
            !mobileChatToggle.contains(event.target)) {
            closeMobileSidebar();
        }
    });
    
    // Close mobile sidebar on escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && chatSidebar.classList.contains('mobile-open')) {
            closeMobileSidebar();
        }
    });
}

// Initialize Socket.IO connection
function initializeSocket() {
    try {
        console.log('🔌 Initializing Socket.IO connection...');
        console.log('🔍 Testing server connection...');
        
        // Test if server is reachable
        fetch('http://localhost:5000/api/health')
            .then(response => response.json())
            .then(data => {
                console.log('✅ Server is reachable:', data);
            })
            .catch(error => {
                console.error('❌ Server is not reachable:', error);
            });
        
        socket = io('http://localhost:5000');
        
        socket.on('connect', () => {
            console.log('✅ Connected to chat server');
            console.log('Socket ID:', socket.id);
            console.log('Socket connected:', socket.connected);
            
            // Join the user's room
            socket.emit('join', {
                userId: currentUser.id,
                userType: currentUser.role,
                role: currentUser.role,
                name: `${currentUser.firstName} ${currentUser.lastName}`
            });
            
            console.log('📤 Join event sent:', {
                userId: currentUser.id,
                userType: currentUser.role,
                role: currentUser.role,
                name: `${currentUser.firstName} ${currentUser.lastName}`
            });
            
            // Test basic Socket.IO communication
            console.log('🧪 Testing Socket.IO communication...');
            socket.emit('testEvent', { 
                message: 'Hello from frontend', 
                userId: currentUser.id,
                timestamp: new Date()
            });
            console.log('📤 Test event emitted');
        });
        
        socket.on('connect_error', (error) => {
            console.error('❌ Socket.IO connection error:', error);
        });
        
        socket.on('disconnect', (reason) => {
            console.log('❌ Socket.IO disconnected:', reason);
        });
        
        socket.on('joined', (data) => {
            console.log('✅ Joined chat room:', data);
        });
        
        // Test event listener to see if we can receive any events
        socket.onAny((eventName, ...args) => {
            console.log('🔍 Received Socket.IO event:', eventName, args);
        });
        
        // Test if we can receive a simple test event
        socket.emit('testEvent', { message: 'Hello from frontend' });
        
        socket.on('testResponse', (data) => {
            console.log('✅ Test response received:', data);
        });
        
        // Test if we can receive events from other users
        socket.on('testMessage', (data) => {
            console.log('✅ Test message received from another user:', data);
        });
        
        socket.on('newMessage', (data) => {
            console.log('📨 Socket.IO newMessage event received:', data);
            handleNewMessage(data);
        });
        
        socket.on('messageSent', (data) => {
            console.log('✅ Message sent confirmation:', data);
            updateMessageStatus(data.messageId, data.status || 'sent');
        });
        
        socket.on('userTyping', (data) => {
            console.log('⌨️ Socket.IO userTyping event received:', data);
            showTypingIndicator(data);
        });
        
        socket.on('messageRead', (data) => {
            console.log('📖 Message read:', data);
            updateMessageReadStatus(data);
        });
        
        socket.on('messageStatusUpdate', (data) => {
            console.log('📊 Message status update:', data);
            updateMessageStatus(data.messageId, data.status);
        });
        
        // Handle real-time message status updates
        socket.on('messageDelivered', (data) => {
            console.log('📬 Message delivered:', data);
            updateMessageStatus(data.messageId, 'delivered');
        });
        
        socket.on('messageRead', (data) => {
            console.log('📖 Message read confirmation:', data);
            if (data.messageIds && Array.isArray(data.messageIds)) {
                data.messageIds.forEach(messageId => {
                    updateMessageStatus(messageId, 'read');
                });
            }
        });
        
        socket.on('conversationUpdate', (data) => {
            console.log('💬 Conversation update:', data);
            handleConversationUpdate(data);
        });
        
        // Handle user online/offline status
        socket.on('userOnline', (data) => {
            console.log('🟢 User came online:', data);
            updateUserStatus(data.userId, 'online');
        });
        
        socket.on('userOffline', (data) => {
            console.log('🔴 User went offline:', data);
            updateUserStatus(data.userId, 'offline');
        });
        
        // Handle connection status
        socket.on('connect', () => {
            console.log('✅ Reconnected to chat server');
            showConnectionStatus('Connected', 'success');
        });
        
        socket.on('disconnect', () => {
            console.log('❌ Disconnected from chat server');
            showConnectionStatus('Disconnected', 'error');
        });
        
        socket.on('connect_error', (error) => {
            console.error('❌ Connection error:', error);
            showConnectionStatus('Connection Error', 'error');
        });
        
        socket.on('disconnect', () => {
            console.log('Disconnected from chat server');
        });
        
        socket.on('connect_error', (error) => {
            console.error('Socket connection error:', error);
        });
        
    } catch (error) {
        console.error('Error initializing Socket.IO:', error);
    }
}

// Load conversations for the current user
async function loadConversations() {
    try {
        const token = localStorage.getItem('authToken');
        
        if (!token) {
            console.warn('No authentication token found, showing empty state');
            showMessage('No authentication token found. Chat features may be limited.', 'info');
            displayEmptyConversations();
            return;
        }
        
        console.log('Token found:', token.substring(0, 20) + '...');
        console.log('Current user data:', currentUser);
        console.log('Making request to:', 'http://localhost:5000/api/chat/conversations');
        
        const response = await fetch('http://localhost:5000/api/chat/conversations', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            console.error('Response not OK:', {
                status: response.status,
                statusText: response.statusText,
                url: response.url
            });
            
            if (response.status === 403) {
                const errorData = await response.json();
                console.error('Authentication error:', errorData);
                showMessage(`Authentication failed: ${errorData.message}. Chat features may be limited.`, 'error');
                displayEmptyConversations();
                return;
            }
            
            // Try to get error details
            try {
                const errorData = await response.json();
                console.error('Error response data:', errorData);
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message || 'Unknown error'}`);
            } catch (parseError) {
                console.error('Could not parse error response:', parseError);
                throw new Error(`HTTP error! status: ${response.status}, statusText: ${response.statusText}`);
            }
        }
        
        const data = await response.json();
        conversations = data.conversations;
        
        console.log('✅ Conversations loaded:', conversations);
        console.log('📊 Conversations data:', JSON.stringify(conversations, null, 2));
        
        if (conversations.length === 0) {
            console.log('⚠️ No conversations found - this might be the issue');
        } else {
            console.log('🎉 Found conversations, calling displayConversations()');
        }
        
        displayConversations();
        
    } catch (error) {
        console.error('Error loading conversations:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        showMessage(`Error loading conversations: ${error.message}`, 'error');
        
        // Show empty state
        displayEmptyConversations();
    }
}

// Display conversations in the sidebar
function displayConversations() {
    console.log('🔄 displayConversations() called with:', conversations.length, 'conversations');
    
    if (conversations.length === 0) {
        console.log('⚠️ No conversations, showing empty state');
        displayEmptyConversations();
        return;
    }
    
    console.log('🎯 Creating conversation elements...');
    conversationsList.innerHTML = '';
    
    conversations.forEach((conversation, index) => {
        console.log(`📝 Creating conversation ${index + 1}:`, conversation);
        const conversationElement = createConversationElement(conversation);
        conversationsList.appendChild(conversationElement);
        console.log(`✅ Conversation element ${index + 1} added to DOM`);
    });
    
    // Update header subtitle
    chatHeaderSubtitle.textContent = `${conversations.length} conversation${conversations.length === 1 ? '' : 's'}`;
    console.log('✅ Header subtitle updated');
    
    // Auto-open mobile sidebar if on mobile and conversations exist
    if (window.innerWidth <= 768 && conversations.length > 0) {
        console.log('📱 Auto-opening mobile sidebar for conversations');
        chatSidebar.classList.add('mobile-open');
    }
    
    // Update mobile toggle button with conversation count
    updateMobileToggleButton();
}

// Display empty conversations state
function displayEmptyConversations() {
    conversationsList.innerHTML = `
        <div class="no-conversations">
            <i class="fas fa-comments"></i>
            <h3>No Conversations Yet</h3>
            <p>${currentUser.role === 'student' ? 'Your psychologist will appear here once assigned.' : 'Your students will appear here once they start conversations.'}</p>
        </div>
    `;
    
    chatHeaderSubtitle.textContent = 'No conversations yet';
    
    // Update mobile toggle button
    updateMobileToggleButton();
}

// Create conversation element
function createConversationElement(conversation) {
    console.log('🔨 Creating conversation element for:', conversation);
    
    const div = document.createElement('div');
    div.className = 'conversation-item';
    div.dataset.userId = conversation.userId;
    
    const lastMessage = conversation.lastMessage || 'No messages yet';
    const lastMessageTime = conversation.lastMessageTime ? formatTime(conversation.lastMessageTime) : '';
    const unreadCount = conversation.unreadCount || 0;
    
    console.log('📋 Conversation details:', {
        userId: conversation.userId,
        name: `${conversation.firstName} ${conversation.lastName}`,
        lastMessage: lastMessage,
        lastMessageTime: lastMessageTime,
        unreadCount: unreadCount
    });
    
    div.innerHTML = `
        <div class="conversation-avatar">
            ${getInitials(conversation.firstName, conversation.lastName)}
        </div>
        <div class="conversation-info">
            <div class="conversation-name">${conversation.firstName} ${conversation.lastName}</div>
            <div class="conversation-last-message">${lastMessage}</div>
        </div>
        <div class="conversation-meta">
            <div class="conversation-time">${lastMessageTime}</div>
            ${unreadCount > 0 ? `<div class="unread-badge">${unreadCount}</div>` : ''}
        </div>
    `;
    
    // Add click event
    div.addEventListener('click', () => {
        console.log('🖱️ Conversation clicked:', conversation);
        selectConversation(conversation);
    });
    
    console.log('✅ Conversation element created successfully');
    return div;
}

// Select a conversation
function selectConversation(conversation) {
    // Remove active class from all conversations
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to selected conversation
    const selectedElement = document.querySelector(`[data-user-id="${conversation.userId}"]`);
    if (selectedElement) {
        selectedElement.classList.add('active');
    }
    
    currentConversation = conversation;
    
    // Update chat header
    updateChatHeader(conversation);
    
    // Show chat input
    chatInputContainer.style.display = 'block';
    
    // Load messages
    loadMessages(conversation.userId);
    
    // Mark messages as read
    markMessagesAsRead(conversation.userId);
    
    // Close mobile sidebar on mobile
    if (window.innerWidth <= 768) {
        chatSidebar.classList.remove('mobile-open');
    }
}

// Update chat header with conversation info
function updateChatHeader(conversation) {
    chatContactName.textContent = `${conversation.firstName} ${conversation.lastName}`;
    chatContactStatus.textContent = conversation.role === 'psychologist' ? 'Psychologist' : 'Student';
    chatAvatar.innerHTML = getInitials(conversation.firstName, conversation.lastName);
    
    chatMessagesHeader.style.display = 'flex';
}

// Load messages for a conversation
async function loadMessages(otherUserId) {
    try {
        console.log('Loading messages for user:', otherUserId);
        
        const token = localStorage.getItem('authToken');
        const response = await fetch(`http://localhost:5000/api/chat/messages/${otherUserId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Messages loaded:', data.messages.length);
        
        // Clear existing messages
        chatMessages.innerHTML = '';
        
        // Display messages
        data.messages.forEach(message => {
            const messageElement = createMessageElement(message);
            chatMessages.appendChild(messageElement);
        });
        
        // Scroll to bottom
        scrollToBottom();
        
    } catch (error) {
        console.error('Error loading messages:', error);
        showMessage('Error loading messages', 'error');
    }
}

// Create message element
function createMessageElement(message) {
    const div = document.createElement('div');
    div.className = `message ${message.senderId === currentUser.id ? 'sent' : 'received'}`;
    div.dataset.messageId = message.id;
    
    const time = formatTime(message.createdAt);
    const statusIcon = getMessageStatusIcon(message.status);
    
    div.innerHTML = `
        <div class="message-avatar">
            ${getInitials(message.sender.firstName, message.sender.lastName)}
        </div>
        <div class="message-content">
            <p class="message-text">${escapeHtml(message.message)}</p>
            <div class="message-meta">
                <div class="message-time">${time}</div>
                ${message.senderId === currentUser.id ? `<div class="message-status">${statusIcon}</div>` : ''}
            </div>
        </div>
    `;
    
    return div;
}

// Handle message submission
async function handleMessageSubmit(event) {
    event.preventDefault();
    
    if (!currentConversation) {
        showMessage('Please select a conversation first', 'error');
        return;
    }
    
    const message = chatInput.value.trim();
    if (!message) {
        return;
    }
    
    // Generate temporary message ID for real-time updates
    const tempMessageId = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    // Create temporary message element with "sending" status
    const tempMessage = {
        id: tempMessageId,
        senderId: currentUser.id,
        message: message,
        createdAt: new Date(),
        sender: {
            firstName: currentUser.firstName,
            lastName: currentUser.lastName
        },
        status: 'sending'
    };
    
    const messageElement = createMessageElement(tempMessage);
    chatMessages.appendChild(messageElement);
    scrollToBottom();
    
    // Clear input immediately for better UX
    chatInput.value = '';
    autoResizeTextarea();
    
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('http://localhost:5000/api/chat/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receiverId: currentConversation.userId,
                message: message,
                messageType: 'text'
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Replace temporary message with real message
        const realMessageElement = createMessageElement(data.message);
        messageElement.replaceWith(realMessageElement);
        
        // Send via Socket.IO for real-time delivery
        if (socket) {
            console.log('📤 Sending message via Socket.IO:', {
                receiverId: currentConversation.userId,
                message: message,
                senderId: currentUser.id,
                senderName: `${currentUser.firstName} ${currentUser.lastName}`,
                messageId: data.message.id
            });
            
            socket.emit('sendMessage', {
                receiverId: currentConversation.userId,
                message: message,
                senderId: currentUser.id,
                senderName: `${currentUser.firstName} ${currentUser.lastName}`,
                messageId: data.message.id
            });
            
            console.log('✅ Socket.IO sendMessage event emitted');
            
            // Update message status to sent immediately
            updateMessageStatus(data.message.id, 'sent');
        } else {
            console.log('❌ No socket available for real-time delivery');
            // Update status to sent even without socket
            updateMessageStatus(data.message.id, 'sent');
        }
        
        // Update conversation list
        updateConversationLastMessage(message);
        
    } catch (error) {
        console.error('Error sending message:', error);
        
        // Update message status to failed
        updateMessageStatus(tempMessageId, 'failed');
        showMessage('Error sending message', 'error');
    }
}

// Handle typing indicator
function handleTyping() {
    if (!currentConversation || !socket) {
        console.log('❌ Typing blocked - no conversation or socket:', { 
            hasConversation: !!currentConversation, 
            hasSocket: !!socket 
        });
        return;
    }
    
    console.log('⌨️ Typing detected, sending indicator...');
    
    // Clear existing timeout
    if (typingTimeout) {
        clearTimeout(typingTimeout);
    }
    
    // Send typing indicator
    const typingData = {
        receiverId: currentConversation.userId,
        senderId: currentUser.id,
        senderName: `${currentUser.firstName} ${currentUser.lastName}`,
        isTyping: true
    };
    
    console.log('📤 Sending typing indicator via Socket.IO:', typingData);
    socket.emit('typing', typingData);
    
    console.log('✅ Typing indicator sent');
    
    // Set timeout to stop typing indicator
    typingTimeout = setTimeout(() => {
        if (socket) {
            console.log('⏰ Stopping typing indicator');
            const stopTypingData = {
                receiverId: currentConversation.userId,
                senderId: currentUser.id,
                senderName: `${currentUser.firstName} ${currentUser.lastName}`,
                isTyping: false
            };
            
            console.log('📤 Sending stop typing indicator via Socket.IO:', stopTypingData);
            socket.emit('typing', stopTypingData);
        }
    }, 1000);
}

// Show typing indicator
function showTypingIndicator(data) {
    console.log('⌨️ showTypingIndicator called with:', data);
    console.log('Current conversation:', currentConversation);
    console.log('Data sender ID:', data.senderId);
    console.log('Current conversation user ID:', currentConversation?.userId);
    
    if (!currentConversation) {
        console.log('❌ No current conversation, ignoring typing indicator');
        return;
    }
    
    if (data.senderId !== currentConversation.userId) {
        console.log('❌ Typing not from current conversation user, ignoring');
        return;
    }
    
    console.log('✅ Processing typing indicator...');
    
    // Remove existing typing indicator
    const existingIndicator = document.querySelector('.typing-indicator');
    if (existingIndicator) {
        existingIndicator.remove();
    }
    
    if (data.isTyping) {
        console.log('✅ Showing typing indicator');
        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.innerHTML = `
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
            <span class="typing-text">${data.senderName} is typing...</span>
        `;
        chatMessages.appendChild(indicator);
        scrollToBottom();
    } else {
        console.log('✅ Hiding typing indicator');
    }
}

// Get message status icon
function getMessageStatusIcon(status) {
    const icons = {
        'sending': '<i class="fas fa-clock" style="color: #94a3b8;" title="Sending..."></i>',
        'sent': '<i class="fas fa-check" style="color: #94a3b8;" title="Sent"></i>',
        'delivered': '<i class="fas fa-check-double" style="color: #3b82f6;" title="Delivered"></i>',
        'read': '<i class="fas fa-check-double" style="color: #10b981;" title="Read"></i>',
        'failed': '<i class="fas fa-exclamation-triangle" style="color: #ef4444;" title="Failed to send"></i>'
    };
    return icons[status] || icons['sent'];
}

// Update message status
function updateMessageStatus(messageId, status) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (messageElement) {
        const statusElement = messageElement.querySelector('.message-status');
        if (statusElement) {
            statusElement.innerHTML = getMessageStatusIcon(status);
        }
    }
}

// Handle new message from Socket.IO
function handleNewMessage(data) {
    console.log('📨 handleNewMessage called with:', data);
    console.log('Current conversation:', currentConversation);
    console.log('Message sender ID:', data.senderId);
    console.log('Current conversation user ID:', currentConversation?.userId);
    
    if (!currentConversation) {
        console.log('❌ No current conversation, ignoring message');
        return;
    }
    
    if (data.senderId !== currentConversation.userId) {
        console.log('❌ Message not from current conversation user, ignoring');
        return;
    }
    
    console.log('✅ Processing new message...');
    
    // Create and add message
    const messageElement = createMessageElement({
        id: data.messageId || 'temp_' + Date.now(),
        senderId: data.senderId,
        message: data.message,
        createdAt: data.timestamp,
        sender: {
            firstName: data.senderName.split(' ')[0],
            lastName: data.senderName.split(' ')[1] || ''
        },
        status: data.status || 'delivered'
    });
    
    chatMessages.appendChild(messageElement);
    scrollToBottom();
    
    console.log('✅ Message added to chat');
    
    // Update conversation list
    updateConversationLastMessage(data.message);
    
    // Mark as read if conversation is active
    markMessagesAsRead(data.senderId);
    
    // Send read receipt
    if (socket) {
        socket.emit('messageRead', {
            senderId: data.senderId,
            receiverId: currentUser.id,
            messageIds: [data.messageId]
        });
        console.log('✅ Read receipt sent');
    }
}

// Update conversation last message
function updateConversationLastMessage(message) {
    if (!currentConversation) return;
    
    const conversationElement = document.querySelector(`[data-user-id="${currentConversation.userId}"]`);
    if (conversationElement) {
        const lastMessageElement = conversationElement.querySelector('.conversation-last-message');
        if (lastMessageElement) {
            lastMessageElement.textContent = message;
        }
        
        const timeElement = conversationElement.querySelector('.conversation-time');
        if (timeElement) {
            timeElement.textContent = formatTime(new Date());
        }
        
        // Move conversation to top of list
        const conversationsList = document.getElementById('conversationsList');
        if (conversationsList && conversationElement.parentNode === conversationsList) {
            conversationsList.insertBefore(conversationElement, conversationsList.firstChild);
        }
    }
}

// Mark messages as read
async function markMessagesAsRead(senderId) {
    try {
        const token = localStorage.getItem('authToken');
        
        // Get all unread message IDs for this conversation
        const unreadMessages = document.querySelectorAll(`[data-message-id]:not(.sent) .message-status`);
        const messageIds = [];
        
        // Find unread messages from this sender
        const messages = document.querySelectorAll('.message:not(.sent)');
        messages.forEach(message => {
            const messageId = message.dataset.messageId;
            if (messageId && !messageId.startsWith('temp_')) {
                messageIds.push(parseInt(messageId));
            }
        });
        
        if (messageIds.length > 0) {
            await fetch(`http://localhost:5000/api/chat/mark-read-bulk`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messageIds: messageIds,
                    senderId: senderId
                })
            });
        }
        
        // Update unread badge
        const conversationElement = document.querySelector(`[data-user-id="${senderId}"]`);
        if (conversationElement) {
            const unreadBadge = conversationElement.querySelector('.unread-badge');
            if (unreadBadge) {
                unreadBadge.remove();
            }
        }
        
    } catch (error) {
        console.error('Error marking messages as read:', error);
    }
}

// Update message read status
function updateMessageReadStatus(data) {
    console.log('📖 Message read by:', data.receiverId);
    
    if (data.messageIds && Array.isArray(data.messageIds)) {
        data.messageIds.forEach(messageId => {
            updateMessageStatus(messageId, 'read');
        });
    }
}

// Handle conversation updates
function handleConversationUpdate(data) {
    // Update conversation list if needed
    if (data.type === 'newMessage') {
        // Find and update the conversation
        const conversationElement = document.querySelector(`[data-user-id="${data.senderId}"]`);
        if (conversationElement) {
            const lastMessageElement = conversationElement.querySelector('.conversation-last-message');
            if (lastMessageElement) {
                lastMessageElement.textContent = data.message;
            }
            
            const timeElement = conversationElement.querySelector('.conversation-time');
            if (timeElement) {
                timeElement.textContent = formatTime(new Date());
            }
            
            // Move to top
            const conversationsList = document.getElementById('conversationsList');
            if (conversationsList) {
                conversationsList.insertBefore(conversationElement, conversationsList.firstChild);
            }
        }
    }
}

// Toggle mobile chat sidebar
function toggleMobileChat() {
    chatSidebar.classList.toggle('mobile-open');
    
    // Add/remove body scroll lock
    if (chatSidebar.classList.contains('mobile-open')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

// Close mobile sidebar when clicking outside
function closeMobileSidebar() {
    if (window.innerWidth <= 768 && chatSidebar.classList.contains('mobile-open')) {
        chatSidebar.classList.remove('mobile-open');
        document.body.style.overflow = '';
    }
}

// Handle window resize
function handleWindowResize() {
    if (window.innerWidth > 768) {
        chatSidebar.classList.remove('mobile-open');
        document.body.style.overflow = '';
    }
}

// Update mobile toggle button (removed badge functionality)
function updateMobileToggleButton() {
    // No longer adding conversation count badge
    // Function kept for potential future use
}

// Auto-resize textarea
function autoResizeTextarea() {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
}

// Scroll chat to bottom
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Check if we should auto-open a specific psychologist chat
function checkAutoOpenPsychologist() {
    const psychologistId = localStorage.getItem('openChatWithPsychologist');
    if (psychologistId && currentUser.role === 'student') {
        console.log('🎯 Auto-opening chat with psychologist:', psychologistId);
        
        // Clear the stored ID so it doesn't auto-open again
        localStorage.removeItem('openChatWithPsychologist');
        
        // Wait for conversations to load, then auto-select the psychologist
        setTimeout(() => {
            const conversationElement = document.querySelector(`[data-user-id="${psychologistId}"]`);
            if (conversationElement) {
                console.log('✅ Found psychologist conversation, auto-selecting...');
                conversationElement.click();
            } else {
                console.log('⚠️ Psychologist conversation not found, may need to wait longer');
                // Try again after a longer delay
                setTimeout(() => {
                    const retryElement = document.querySelector(`[data-user-id="${psychologistId}"]`);
                    if (retryElement) {
                        console.log('✅ Found psychologist conversation on retry, auto-selecting...');
                        retryElement.click();
                    }
                }, 1000);
            }
        }, 500); // Wait 500ms for conversations to load
    }
}

// Utility functions
function getInitials(firstName, lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
        return 'Yesterday';
    } else {
        return date.toLocaleDateString();
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show message function
function showMessage(message, type = 'info') {
    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message-toast ${type}`;
    messageDiv.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to page
    document.body.appendChild(messageDiv);
    
    // Show message
    setTimeout(() => {
        messageDiv.classList.add('show');
    }, 100);
    
    // Hide message
    setTimeout(() => {
        messageDiv.classList.remove('show');
        setTimeout(() => {
            messageDiv.remove();
        }, 300);
    }, 3000);
}

// Update user online/offline status
function updateUserStatus(userId, status) {
    if (currentConversation && currentConversation.userId == userId) {
        const statusElement = document.getElementById('chatContactStatus');
        if (statusElement) {
            statusElement.textContent = status === 'online' ? 'Online' : 'Offline';
            statusElement.style.color = status === 'online' ? '#10b981' : '#6b7280';
        }
    }
}

// Show connection status
function showConnectionStatus(message, type) {
    // Remove existing status if any
    const existingStatus = document.querySelector('.connection-status');
    if (existingStatus) {
        existingStatus.remove();
    }
    
    // Create status element
    const statusDiv = document.createElement('div');
    statusDiv.className = `connection-status ${type}`;
    statusDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'wifi' : 'exclamation-triangle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to chat header
    const chatHeader = document.getElementById('chatMessagesHeader');
    if (chatHeader) {
        chatHeader.appendChild(statusDiv);
        
        // Auto-hide after 3 seconds for success messages
        if (type === 'success') {
            setTimeout(() => {
                if (statusDiv.parentNode) {
                    statusDiv.remove();
                }
            }, 3000);
        }
    }
}

// Go to dashboard function
function goToDashboard() {
    if (currentUser.role === 'student') {
        window.location.href = 'student-dashboard.html';
    } else if (currentUser.role === 'psychologist') {
        window.location.href = 'psychologist-dashboard.html';
    } else {
        window.location.href = 'admin-dashboard.html';
    }
}

// Load assessments function
function loadAssessments() {
    if (currentUser.role === 'student') {
        window.location.href = 'student-dashboard.html#assessments';
    } else if (currentUser.role === 'psychologist') {
        window.location.href = 'psychologist-dashboard.html#assessments';
    }
}

// Export functions for global access
window.goToDashboard = goToDashboard;
window.loadAssessments = loadAssessments;

// Debug function to check chat state
window.debugChatState = function() {
    console.log('=== CHAT DEBUG STATE ===');
    console.log('Current user:', currentUser);
    console.log('Current conversation:', currentConversation);
    console.log('Conversations:', conversations);
    console.log('Socket connected:', socket ? socket.connected : 'No socket');
    console.log('LocalStorage currentUser:', localStorage.getItem('currentUser'));
    console.log('LocalStorage authToken:', localStorage.getItem('authToken') ? 'Exists' : 'Missing');
    console.log('Page URL:', window.location.href);
    console.log('Page loaded at:', new Date().toISOString());
    console.log('=======================');
};

// Test function to simulate student login
window.testStudentChat = function() {
    const testStudent = {
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@student.com',
        role: 'student'
    };
    
    localStorage.setItem('currentUser', JSON.stringify(testStudent));
    localStorage.setItem('authToken', 'test-token-123');
    
    console.log('Test student data set:', testStudent);
    showMessage('Test student login set! Refresh the page to test.', 'success');
};

// Debug function to check localStorage
window.debugLocalStorage = function() {
    console.log('=== LocalStorage Debug ===');
    console.log('currentUser:', localStorage.getItem('currentUser'));
    console.log('authToken:', localStorage.getItem('authToken'));
    
    try {
        const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
        console.log('Parsed user:', user);
        console.log('User ID:', user.id);
        console.log('User role:', user.role);
        console.log('User name:', user.firstName, user.lastName);
    } catch (e) {
        console.error('Error parsing user:', e);
    }
    
    console.log('========================');
};
