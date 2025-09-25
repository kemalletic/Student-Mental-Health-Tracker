// ========================================
// CLEAN CHAT SYSTEM - REIMPLEMENTED
// ========================================

// Global variables
let currentUser = null;
let currentConversation = null;
let conversations = [];
let chatSocket = null;

// DOM elements
let chatMessages = null;
let chatInput = null;
let chatInputContainer = null;
let chatContactName = null;
let chatSidebar = null;
let conversationsList = null;

// Initialize chat system
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing clean chat system...');
    
    // Get DOM elements
    initializeDOMElements();
    
    // Check authentication
    if (!checkAuthentication()) {
        console.log('❌ User not authenticated');
        return;
    }
    
    // Initialize role-based navigation
    initializeRoleBasedNavigation();
    
    // Initialize chat
    initializeChat();
});

// Initialize DOM elements
function initializeDOMElements() {
    chatMessages = document.getElementById('chatMessages');
    chatInput = document.getElementById('chatInput');
    chatInputContainer = document.getElementById('chatInputContainer');
    chatContactName = document.getElementById('chatContactName');
    chatSidebar = document.getElementById('chatSidebar');
    conversationsList = document.getElementById('conversationsList');
    
    console.log('✅ DOM elements initialized');
}

// Check user authentication
function checkAuthentication() {
    const userData = localStorage.getItem('currentUser');
    const authToken = localStorage.getItem('authToken');
    
    if (!userData || !authToken) {
        console.log('❌ No authentication data found');
        return false;
    }
    
    try {
        currentUser = JSON.parse(userData);
        console.log('✅ User authenticated:', currentUser.firstName, currentUser.lastName);
        return true;
    } catch (error) {
        console.error('❌ Error parsing user data:', error);
        return false;
    }
}

// Initialize role-based navigation
function initializeRoleBasedNavigation() {
    console.log('🔧 Initializing role-based navigation...');
    
    if (!currentUser) {
        console.log('❌ No current user found for navigation');
        return;
    }
    
    // Update user name and role display
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    const mobileUserName = document.getElementById('mobileUserName');
    const mobileUserRole = document.getElementById('mobileUserRole');
    
    if (userName) {
        userName.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    if (userRole) {
        userRole.textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
    }
    if (mobileUserName) {
        mobileUserName.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    }
    if (mobileUserRole) {
        mobileUserRole.textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
    }
    
    // Show/hide navigation based on role
    const studentNavs = document.querySelectorAll('.student-nav');
    const psychologistNavs = document.querySelectorAll('.psychologist-nav');
    
    if (currentUser.role === 'student') {
        console.log('✅ Showing student navigation');
        studentNavs.forEach(nav => nav.style.display = 'block');
        psychologistNavs.forEach(nav => nav.style.display = 'none');
    } else if (currentUser.role === 'psychologist') {
        console.log('✅ Showing psychologist navigation');
        studentNavs.forEach(nav => nav.style.display = 'none');
        psychologistNavs.forEach(nav => nav.style.display = 'block');
    } else {
        console.log('❌ Unknown user role:', currentUser.role);
        // Default to student navigation
        studentNavs.forEach(nav => nav.style.display = 'block');
        psychologistNavs.forEach(nav => nav.style.display = 'none');
    }
    
    console.log('✅ Role-based navigation initialized');
}

// Initialize chat system
async function initializeChat() {
    console.log('🔧 Initializing chat system...');
        
        // Load conversations
    await loadConversations();
    
    // Initialize socket connection
    initializeSocket();
    
    // Setup event listeners
    setupEventListeners();
    
    console.log('✅ Chat system initialized');
}

// Load conversations from API
async function loadConversations() {
    try {
        console.log('📥 Loading conversations...');
        
        const response = await fetch('http://localhost:5000/api/chat/conversations', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        conversations = data.conversations || [];
        
        console.log('✅ Conversations loaded:', conversations.length);
        displayConversations();
        
    } catch (error) {
        console.error('❌ Error loading conversations:', error);
    }
}

// Display conversations in sidebar
function displayConversations() {
    if (!conversationsList) return;
    
    conversationsList.innerHTML = '';
    
    conversations.forEach(conversation => {
        const conversationElement = createConversationElement(conversation);
        conversationsList.appendChild(conversationElement);
    });
    
    console.log('✅ Conversations displayed');
}

// Create conversation element
function createConversationElement(conversation) {
    const div = document.createElement('div');
    div.className = 'conversation-item';
    div.setAttribute('data-user-id', conversation.userId);
    
    const lastMessage = conversation.lastMessage || 'No messages yet';
    const lastMessageTime = conversation.lastMessageTime ? 
        new Date(conversation.lastMessageTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '';
    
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
            ${conversation.unreadCount > 0 ? `<div class="unread-badge">${conversation.unreadCount}</div>` : ''}
        </div>
    `;
    
    // Add click event
    div.addEventListener('click', () => {
        selectConversation(conversation);
    });
    
    return div;
}

// Get user initials
function getInitials(firstName, lastName) {
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase();
}

// Select conversation
function selectConversation(conversation) {
    console.log('🎯 Selecting conversation:', conversation.firstName, conversation.lastName);
    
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
    if (chatInputContainer) {
    chatInputContainer.style.display = 'block';
    }
    
    // Load messages
    loadMessages(conversation.userId);
    
    // Clear unread count
    clearUnreadCount(conversation.userId);
    
    console.log('✅ Conversation selected');
}

// Update chat header
function updateChatHeader(conversation) {
    if (chatContactName) {
    chatContactName.textContent = `${conversation.firstName} ${conversation.lastName}`;
    }
}

// Load messages for conversation
async function loadMessages(userId) {
    try {
        console.log('📥 Loading messages for user:', userId);
        
        const response = await fetch(`http://localhost:5000/api/chat/messages/${userId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        const messages = data.messages || [];
        
        console.log('✅ Messages loaded:', messages.length);
        displayMessages(messages);
        
    } catch (error) {
        console.error('❌ Error loading messages:', error);
    }
}

// Display messages in chat
function displayMessages(messages) {
    if (!chatMessages) return;
    
        chatMessages.innerHTML = '';
        
    messages.forEach(message => {
            const messageElement = createMessageElement(message);
            chatMessages.appendChild(messageElement);
        });
        
        scrollToBottom();
    console.log('✅ Messages displayed');
}

// Create message element
function createMessageElement(message) {
    const div = document.createElement('div');
    div.className = `message ${message.senderId === currentUser.id ? 'sent' : 'received'}`;
    
    const time = new Date(message.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    div.innerHTML = `
        <div class="message-content">${message.message}</div>
                <div class="message-time">${time}</div>
    `;
    
    return div;
}

// Scroll to bottom of chat
function scrollToBottom() {
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Initialize socket connection
function initializeSocket() {
    console.log('🔌 Initializing socket connection...');
    
    // Check if Socket.IO is available
    if (typeof io === 'undefined') {
        console.error('❌ Socket.IO not loaded');
        return;
    }
    
    // Create socket connection
    chatSocket = io('http://localhost:5000');
    
    chatSocket.on('connect', () => {
        console.log('✅ Connected to chat server');
        
        // Join chat room
        chatSocket.emit('join', {
            userId: currentUser.id,
            userType: currentUser.role,
            name: `${currentUser.firstName} ${currentUser.lastName}`
        });
        
        console.log('📤 Joined chat room');
    });
    
    // Listen for ALL socket events for debugging
    chatSocket.onAny((eventName, ...args) => {
        console.log('🔍 Socket event received:', eventName, args);
        if (eventName === 'newMessage') {
            console.log('🎉 NEW MESSAGE EVENT DETECTED VIA onAny!');
        }
    });
    
    // Handle new messages
    chatSocket.on('newMessage', (data) => {
        console.log('🎉 NEW MESSAGE EVENT RECEIVED!');
        console.log('📨 Message data:', data);
        console.log('🔍 Current user ID:', currentUser?.id);
        console.log('🔍 Message receiver ID:', data.receiverId);
        console.log('🔍 Current conversation:', currentConversation);
        handleNewMessage(data);
    });
    
    // Handle typing indicators
    chatSocket.on('userTyping', (data) => {
        console.log('⌨️ Typing indicator received:', data);
        handleTypingIndicator(data);
    });
    
    // Handle online users
    chatSocket.on('onlineUsers', (users) => {
        console.log('👥 Online users received:', users);
        updateOnlineUsers(users);
    });
    
    console.log('✅ Socket connection initialized');
}

// Handle new message
function handleNewMessage(data) {
    console.log('🔧 Handling new message:', data);
    
    // Check if message is for current user
    if (data.receiverId !== currentUser.id) {
        console.log('❌ Message not for current user');
        return;
    }
    
    console.log('✅ Message is for current user');
    
    // Check if message is from current conversation
    if (currentConversation && data.senderId !== currentConversation.userId) {
        console.log('❌ Message not from current conversation, but will show notification');
        // Don't return - we want to show notifications for all messages
    } else {
        console.log('✅ Message is from current conversation, will display');
    }
    
    // Only add to chat if it's from the current conversation
    if (currentConversation && data.senderId === currentConversation.userId) {
        // Add message to chat
    const messageElement = createMessageElement({
            id: data.messageId,
        senderId: data.senderId,
        message: data.message,
        createdAt: data.timestamp,
        sender: {
            firstName: data.senderName.split(' ')[0],
            lastName: data.senderName.split(' ')[1] || ''
            }
    });
    
        if (chatMessages) {
    chatMessages.appendChild(messageElement);
    scrollToBottom();
    console.log('✅ Message added to chat');
        }
    } else {
        console.log('📱 Message not from current conversation, showing notification only');
        showMessageNotification(data);
    }
    
    // Update conversation list with new message
    updateConversationLastMessage(data);
}

// Update conversation list with new message
function updateConversationLastMessage(data) {
    console.log('🔄 Updating conversation list with new message');
    
    // Find the conversation in the list
    const conversationIndex = conversations.findIndex(conv => conv.userId === data.senderId);
    if (conversationIndex !== -1) {
        // Update the conversation
        conversations[conversationIndex].lastMessage = data.message;
        conversations[conversationIndex].lastMessageTime = data.timestamp;
        conversations[conversationIndex].unreadCount = (conversations[conversationIndex].unreadCount || 0) + 1;
        
        // Update the UI
        const conversationElement = document.querySelector(`[data-user-id="${data.senderId}"]`);
        if (conversationElement) {
            const lastMessageElement = conversationElement.querySelector('.conversation-last-message');
            const timeElement = conversationElement.querySelector('.conversation-time');
            const unreadElement = conversationElement.querySelector('.unread-badge');
            
            if (lastMessageElement) {
                lastMessageElement.textContent = data.message;
            }
            if (timeElement) {
                timeElement.textContent = new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
            }
            if (unreadElement) {
                unreadElement.textContent = conversations[conversationIndex].unreadCount;
            } else if (conversations[conversationIndex].unreadCount > 0) {
                // Add unread badge if it doesn't exist
                const metaElement = conversationElement.querySelector('.conversation-meta');
                if (metaElement) {
                    metaElement.innerHTML += `<div class="unread-badge">${conversations[conversationIndex].unreadCount}</div>`;
                }
            }
        }
        
        console.log('✅ Conversation list updated');
    }
}

// Clear unread count for conversation
function clearUnreadCount(userId) {
    console.log('🧹 Clearing unread count for user:', userId);
    
    // Find the conversation in the list
    const conversationIndex = conversations.findIndex(conv => conv.userId === userId);
    if (conversationIndex !== -1) {
        // Clear unread count
        conversations[conversationIndex].unreadCount = 0;
        
        // Update the UI
        const conversationElement = document.querySelector(`[data-user-id="${userId}"]`);
            if (conversationElement) {
            const unreadElement = conversationElement.querySelector('.unread-badge');
            if (unreadElement) {
                unreadElement.remove();
            }
        }
        
        console.log('✅ Unread count cleared');
    }
}

// Show message notification
function showMessageNotification(data) {
    console.log('🔔 Showing message notification:', data);
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'message-notification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #007bff;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        max-width: 300px;
        cursor: pointer;
    `;
    
    notification.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 5px;">${data.senderName}</div>
        <div style="font-size: 14px;">${data.message}</div>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
            }
    }, 5000);
    
    // Click to focus conversation
    notification.addEventListener('click', () => {
        // Find and select the conversation
        const conversation = conversations.find(conv => conv.userId === data.senderId);
        if (conversation) {
            selectConversation(conversation);
        }
        notification.remove();
    });
    
    console.log('✅ Message notification shown');
}

// Handle typing indicator
function handleTypingIndicator(data) {
    console.log('⌨️ Handling typing indicator:', data);
    
    // Only show typing indicator if it's from current conversation
    if (currentConversation && data.senderId === currentConversation.userId) {
        // Show typing indicator
        showTypingIndicator(data.senderName, data.isTyping);
    }
}

// Show typing indicator
function showTypingIndicator(senderName, isTyping) {
    console.log('⌨️ Showing typing indicator:', senderName, isTyping);
    
    let typingElement = document.getElementById('typingIndicator');
    
    if (isTyping) {
        if (!typingElement) {
            typingElement = document.createElement('div');
            typingElement.id = 'typingIndicator';
            typingElement.className = 'typing-indicator';
            typingElement.style.cssText = `
                padding: 10px 15px;
                color: #666;
                font-style: italic;
                font-size: 14px;
                background: #f8f9fa;
                border-radius: 8px;
                margin: 5px 0;
            `;
            if (chatMessages) {
                chatMessages.appendChild(typingElement);
            }
        }
        typingElement.textContent = `${senderName} is typing...`;
        typingElement.style.display = 'block';
    } else {
        if (typingElement) {
            typingElement.style.display = 'none';
        }
    }
}

// Update online users
function updateOnlineUsers(users) {
    console.log('👥 Updating online users:', users);
    
    // Update online status in conversation list
    users.forEach(user => {
        const conversationElement = document.querySelector(`[data-user-id="${user.id}"]`);
        if (conversationElement) {
            // Add or update online indicator
            let onlineIndicator = conversationElement.querySelector('.online-indicator');
            if (!onlineIndicator) {
                onlineIndicator = document.createElement('span');
                onlineIndicator.className = 'online-indicator';
                onlineIndicator.style.cssText = `
                    width: 8px;
                    height: 8px;
                    background: #28a745;
                    border-radius: 50%;
                    display: inline-block;
                    margin-left: 5px;
                `;
                const lastMessageElement = conversationElement.querySelector('.conversation-last-message');
                if (lastMessageElement) {
                    lastMessageElement.appendChild(onlineIndicator);
                }
            }
            onlineIndicator.style.display = 'inline-block';
        }
    });
}

// Setup event listeners
function setupEventListeners() {
    // Send message on Enter key and handle typing
    if (chatInput) {
        let typingTimeout;
        
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendMessage();
            } else {
                // Send typing indicator
                sendTypingIndicator(true);
                
                // Clear previous timeout
                clearTimeout(typingTimeout);
                
                // Set timeout to stop typing indicator
                typingTimeout = setTimeout(() => {
                    sendTypingIndicator(false);
                }, 1000);
            }
        });
        
        // Stop typing when input loses focus
        chatInput.addEventListener('blur', () => {
            sendTypingIndicator(false);
            clearTimeout(typingTimeout);
        });
    }
    
    // Mobile sidebar functionality
    setupMobileNavigation();
}

// Setup mobile navigation
function setupMobileNavigation() {
    const mobileChatToggle = document.getElementById('mobileChatToggle');
    const mobileSidebarClose = document.getElementById('mobileSidebarClose');
    
    if (mobileChatToggle) {
        mobileChatToggle.addEventListener('click', () => {
            console.log('📱 Mobile chat toggle clicked');
            if (chatSidebar) {
                chatSidebar.classList.add('mobile-open');
                console.log('✅ Mobile sidebar opened');
            }
        });
    }
    
    if (mobileSidebarClose) {
        mobileSidebarClose.addEventListener('click', () => {
            console.log('📱 Mobile sidebar close clicked');
            if (chatSidebar) {
                chatSidebar.classList.remove('mobile-open');
                console.log('✅ Mobile sidebar closed');
            }
        });
    }
    
    // Close sidebar when clicking on a conversation (mobile)
    if (conversationsList) {
        conversationsList.addEventListener('click', (e) => {
            const conversationItem = e.target.closest('.conversation-item');
            if (conversationItem && window.innerWidth <= 768) {
                // Close mobile sidebar after selecting conversation
                setTimeout(() => {
                    if (chatSidebar) {
                        chatSidebar.classList.remove('mobile-open');
                        console.log('✅ Mobile sidebar closed after conversation selection');
                    }
                }, 300);
            }
        });
    }
    
    // Close sidebar when clicking outside (mobile)
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && chatSidebar && chatSidebar.classList.contains('mobile-open')) {
            const isClickInsideSidebar = chatSidebar.contains(e.target);
            const isClickOnToggle = mobileChatToggle && mobileChatToggle.contains(e.target);
            
            if (!isClickInsideSidebar && !isClickOnToggle) {
                chatSidebar.classList.remove('mobile-open');
                console.log('✅ Mobile sidebar closed by outside click');
            }
        }
    });
    
    // Handle window resize
    window.addEventListener('resize', () => {
        if (window.innerWidth > 768 && chatSidebar) {
            chatSidebar.classList.remove('mobile-open');
        }
    });
}

// Send typing indicator
function sendTypingIndicator(isTyping) {
    if (!chatSocket || !currentConversation) return;
    
    console.log('⌨️ Sending typing indicator:', isTyping);
    
    chatSocket.emit('typing', {
        receiverId: currentConversation.userId,
        senderId: currentUser.id,
        senderName: `${currentUser.firstName} ${currentUser.lastName}`,
        isTyping: isTyping
    });
}

// Send message on send button click
function setupSendButton() {
    const sendButton = document.getElementById('chatSendBtn');
    console.log('🔍 Send button found:', sendButton);
    if (sendButton) {
        sendButton.addEventListener('click', (e) => {
            console.log('🖱️ Send button clicked');
            e.preventDefault();
            sendMessage();
        });
        console.log('✅ Send button event listener added');
    } else {
        console.log('❌ Send button not found');
    }
    
    // Prevent form submission
    const chatForm = document.querySelector('form');
    if (chatForm) {
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            sendMessage();
        });
    }
    
    console.log('✅ Event listeners setup');
}

// Call setup functions
setupSendButton();

// Send message
async function sendMessage() {
    console.log('🔧 sendMessage function called');
    console.log('🔍 chatInput:', chatInput);
    console.log('🔍 currentConversation:', currentConversation);
    
    if (!chatInput || !currentConversation) {
        console.log('❌ Cannot send message - missing chatInput or currentConversation');
        return;
    }
    
    const message = chatInput.value.trim();
    if (!message) {
        console.log('❌ Cannot send message - empty message');
        return;
    }
    
    console.log('📤 Sending message:', message);
    
    try {
        // Send to API
        const response = await fetch('http://localhost:5000/api/chat/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
            receiverId: currentConversation.userId,
                message: message
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('✅ Message sent successfully:', data);
        
        // Add message to chat immediately
        const messageElement = createMessageElement(data.message);
        if (chatMessages) {
            chatMessages.appendChild(messageElement);
            scrollToBottom();
        }
        
        // Clear input
        chatInput.value = '';
        
        // Send via socket for real-time delivery
        if (chatSocket) {
            chatSocket.emit('sendMessage', {
                receiverId: currentConversation.userId,
                message: message,
                senderId: currentUser.id,
                senderName: `${currentUser.firstName} ${currentUser.lastName}`,
                messageId: data.message.id
            });
            console.log('📤 Message sent via socket for real-time delivery');
        }
        
        console.log('✅ Message sent successfully');
        
    } catch (error) {
        console.error('❌ Error sending message:', error);
    }
}

// Export functions for global access
window.sendMessage = sendMessage;
window.selectConversation = selectConversation;
