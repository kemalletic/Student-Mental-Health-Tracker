# Profile Update System

## Overview
The Student Mental Health Tracker now supports full profile management for students, with data being stored in the database rather than just locally.

## How It Works

### 1. Profile Loading
- When a user visits the profile page, the system first attempts to load profile data from the backend database
- If the backend is unavailable, it falls back to localStorage
- If no profile exists, it creates a default profile based on the user's basic information

### 2. Profile Editing
- Users can click "Edit Profile" to enter edit mode
- All form fields become editable
- Users can modify their personal information, academic details, etc.

### 3. Profile Saving
- When users click "Save Changes", the system attempts to save to the backend database first
- If successful, the profile is updated in the database and localStorage is updated
- If the backend is unavailable, it falls back to localStorage with a warning message

### 4. Data Persistence
- Profile data is stored in the database and persists across sessions
- Changes are immediately reflected in the user interface
- The system maintains data consistency between database and localStorage

## API Endpoints

### GET `/api/auth/profile/:userId`
- Fetches user profile data from the database
- Requires authentication token
- Returns user data (excluding password)

### PUT `/api/auth/profile/:userId`
- Updates user profile data in the database
- Requires authentication token
- Validates required fields (firstName, lastName, email)
- Checks for email uniqueness
- Returns updated user data

## Frontend Implementation

### Key Files
- `user-profile.html` - Profile page UI
- `scripts/user-profile.js` - Profile management logic
- `scripts/config.js` - API configuration

### Key Functions
- `loadUserProfile()` - Loads profile data from backend/localStorage
- `saveProfileChanges()` - Saves profile changes to backend/localStorage
- `displayProfileData()` - Displays profile data in the form
- `collectFormData()` - Collects form data for saving

## Database Schema

The profile data is stored in the `Users` table with the following relevant fields:
- `id` - Primary key
- `firstName` - User's first name
- `lastName` - User's last name
- `email` - User's email address
- `institution` - User's educational institution
- `studentId` - Student ID number
- `role` - User role (student, psychologist, admin)
- `createdAt` - Account creation timestamp
- `updatedAt` - Last update timestamp

## Testing

Use the `test-profile-update.html` file to test the profile update functionality:
1. Open the test file in a browser
2. Make sure you're logged in to the system
3. Click "Test Profile Load" to verify profile loading
4. Click "Test Profile Update" to test profile updating
5. Click "Test Profile Persistence" to verify data persistence

## Error Handling

The system includes comprehensive error handling:
- Network errors fall back to localStorage
- Validation errors are displayed to the user
- Backend errors are logged for debugging
- User-friendly error messages are shown

## Security

- All API calls require authentication tokens
- Users can only access and modify their own profiles
- Sensitive fields (password, role) are protected from modification
- Email uniqueness is validated to prevent conflicts

## Future Enhancements

- Profile picture upload
- Additional student-specific fields
- Profile completion progress tracking
- Data export functionality
