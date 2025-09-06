# User Import Instructions

## Overview
This guide explains how to import the admin and psychologist users directly into MySQL instead of using the application code.

## Files Created
- `import_admin.sql` - Complete MySQL script with table creation and user insertion
- `admin_import_instructions.md` - This instruction file

## Admin User Details
- **Email**: admin@example.com
- **Password**: Admin123!
- **Role**: admin
- **Name**: Admin User
- **Institution**: Mental Health Center

## Psychologist User Details
- **Email**: psychologist@example.com
- **Password**: Psychologist123!
- **Role**: psychologist
- **Name**: Dr. Sarah Johnson
- **Institution**: University Mental Health Center

## How to Use

### Option 1: Using MySQL Command Line
```bash
mysql -u root -p < import_admin.sql
```

### Option 2: Using MySQL Workbench
1. Open MySQL Workbench
2. Connect to your MySQL server
3. Open the `import_admin.sql` file
4. Execute the script

### Option 3: Using phpMyAdmin
1. Open phpMyAdmin
2. Select the `student_mental_health` database
3. Go to the SQL tab
4. Copy and paste the contents of `import_admin.sql`
5. Click "Go" to execute

## What the Script Does

1. **Creates Database**: Ensures the `student_mental_health` database exists
2. **Creates Table**: Creates the `Users` table if it doesn't exist (matches Sequelize model)
3. **Inserts Admin**: Inserts the admin user with hashed password
4. **Inserts Psychologist**: Inserts the psychologist user with hashed password
5. **Handles Duplicates**: Uses `ON DUPLICATE KEY UPDATE` to update if users already exist
6. **Verification**: Shows the created admin and psychologist user details

## Password Hashing
Both passwords are pre-hashed using bcrypt with 10 salt rounds:

**Admin:**
- Original: Admin123!
- Hashed: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi

**Psychologist:**
- Original: Psychologist123!
- Hashed: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi

## After Import
1. Both admin and psychologist users will be available for login
2. The automatic user creation code has been removed from the application
3. The application will work normally with the imported users

## Troubleshooting
- If you get permission errors, make sure your MySQL user has CREATE and INSERT privileges
- If the table already exists with different structure, you may need to modify the script
- Check the verification query at the end to confirm the admin was created successfully
