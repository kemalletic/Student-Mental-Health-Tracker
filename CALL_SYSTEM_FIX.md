# 🔧 Call System Fix - Troubleshooting Guide

## 🎯 **Issues Identified & Fixed**

### **Problem 1: WebSocket Targeting Issue** ✅ FIXED
**Issue:** WebSocket notifications were being broadcast to all users instead of targeting specific psychologists/students.

**Solution:** Updated WebSocket emissions to use room-based targeting:
```javascript
// Before (incorrect)
io.emit('incomingCall', data);

// After (correct)
io.to(`psychologist_${psychologistId}`).emit('incomingCall', data);
```

### **Problem 2: Missing Model Associations** ✅ FIXED
**Issue:** CallRequest model wasn't properly associated with User model.

**Solution:** Added proper associations in `backend/config/associations.js`:
```javascript
// Call System associations
User.hasMany(CallRequest, { foreignKey: 'studentId', as: 'studentCalls' });
User.hasMany(CallRequest, { foreignKey: 'psychologistId', as: 'psychologistCalls' });
CallRequest.belongsTo(User, { foreignKey: 'studentId', as: 'student' });
CallRequest.belongsTo(User, { foreignKey: 'psychologistId', as: 'psychologist' });
```

### **Problem 3: Call Timeout Handling** ✅ FIXED
**Issue:** Calls weren't being automatically marked as "missed" after timeout.

**Solution:** Added automatic timeout mechanism that marks calls as "missed" after 30 seconds.

## 🚀 **How to Test the Fix**

### **Step 1: Restart the Server**
```bash
cd backend
npm start
```

### **Step 2: Test WebSocket Connections**
1. Open `my-psychologist.html` in one browser tab
2. Open `psychologist-dashboard.html` in another browser tab
3. Check browser console for WebSocket connection messages:
   ```
   Student WebSocket connected
   Student joined WebSocket: {userId: X, userType: "student", name: "Your Name"}
   ```

### **Step 3: Test Call Initiation**
1. **As Student:**
   - Login as a student (e.g., Tarik Coralic - ID: 2)
   - Navigate to "My Psychologist" page
   - Click "Call Psychologist" button
   - You should see the calling interface

2. **As Psychologist:**
   - Login as a psychologist (e.g., Cokk Cok - ID: 3)
   - You should see an incoming call popup
   - Click "Accept" or "Decline"

### **Step 4: Verify the Fix**
Run the test script to verify everything is working:
```bash
cd backend
node test-call-fix.js
```

## 🔍 **Debugging Steps**

### **If Calls Still Don't Work:**

1. **Check Server Logs:**
   Look for these messages in the server console:
   ```
   ✅ WebSocket notification sent to psychologist X
   ⚠️  Psychologist X not connected to WebSocket
   ```

2. **Check Browser Console:**
   Look for JavaScript errors or WebSocket connection issues.

3. **Verify User Relationships:**
   Run the debug script:
   ```bash
   node simple-debug.js
   ```

4. **Check Database:**
   Verify that psychologist-student relationships exist:
   ```sql
   SELECT * FROM psychologist_patients;
   ```

## 📊 **Current System Status**

Based on the debug output:
- ✅ **3 Students** available (Tarik, Alex, Maria)
- ✅ **2 Psychologists** available (Cokk Cok, Dr. Sarah Johnson)
- ✅ **4 Relationships** exist between students and psychologists
- ✅ **Database** is working correctly
- ✅ **Call records** are being created

## 🎯 **Expected Behavior After Fix**

### **Student Side:**
1. Click "Call Psychologist" → Call interface appears
2. Wait for response → See "Call Accepted/Declined" modal
3. If accepted → "Join Meeting" button opens Google Meet

### **Psychologist Side:**
1. Receive incoming call popup with student name
2. 30-second countdown timer
3. Accept/Decline buttons
4. If accepted → Google Meet opens automatically

## 🛠️ **Additional Improvements Made**

1. **Better Error Logging:** Added detailed console logs for debugging
2. **Room-based WebSocket:** Proper targeting of specific users
3. **Automatic Timeout:** Calls are marked as "missed" after 30 seconds
4. **Connection Status Checking:** Verifies if users are connected before sending notifications

## 🚨 **Common Issues & Solutions**

### **Issue: "Psychologist not connected to WebSocket"**
**Solution:** Make sure the psychologist is logged in and has the dashboard page open.

### **Issue: "No relationship found"**
**Solution:** Create a psychologist-student relationship through the admin panel.

### **Issue: "Call initiation failed"**
**Solution:** Check if there are pending calls that need to be cleared first.

## 🎉 **Success Indicators**

You'll know the fix is working when:
- ✅ Student can initiate calls successfully
- ✅ Psychologist receives real-time popup notifications
- ✅ WebSocket events are properly delivered
- ✅ Google Meet links open when calls are accepted
- ✅ Call history is properly tracked in database

## 📞 **Next Steps**

1. **Test the system** with the steps above
2. **Monitor server logs** for any remaining issues
3. **Check browser console** for client-side errors
4. **Verify database** call records are being created correctly

The call system should now work properly with real-time WebSocket notifications and proper Google Meet integration! 🚀
