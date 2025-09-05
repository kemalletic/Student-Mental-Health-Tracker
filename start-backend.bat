@echo off
echo Starting Student Mental Health Tracker Backend...
echo.
echo Make sure you have:
echo 1. MySQL running
echo 2. Database 'student_mental_health' created
echo 3. Node.js installed
echo.
cd backend
echo Installing dependencies...
npm install
echo.
echo Starting server...
npm run dev
pause 