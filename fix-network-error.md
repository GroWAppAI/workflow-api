# 🔧 Fix Network Error: Complete Guide

## **Problem**: "Health check failed: Network Error" when clicking button in UI

## **Root Cause Analysis**
✅ Backend API: Working perfectly on http://localhost:3000  
✅ CORS Configuration: Properly configured  
✅ API Method: `getHealth()` exists in client.js  
❓ **Issue**: Frontend environment configuration or React startup

---

## **🎯 Solution Steps**

### **Step 1: Quick Browser Test**
1. Open your browser's Developer Tools (F12)
2. Go to **Console** tab
3. Navigate to: http://localhost:3002
4. Paste this test command:
```javascript
fetch('http://localhost:3000/api/workflow/health')
  .then(r => r.json())
  .then(data => console.log('✅ Success:', data))
  .catch(err => console.log('❌ Error:', err.message))
```

### **Step 2: Check Network Tab**
1. In Browser Dev Tools, go to **Network** tab
2. Click the "Check Health" button in the UI
3. Look for the API request to `/health`
4. Check if the request shows:
   - ❌ **Failed to load** = Network/CORS issue
   - ❌ **404 Not Found** = Wrong URL
   - ❌ **500 Error** = Backend issue

### **Step 3: Verify Frontend Configuration**
The React app should be loading from: http://localhost:3002

**If you see "Cannot GET /" or 404:**
```bash
# Stop and restart the frontend:
cd /Users/ronnytzur/getapp-workflows/test-ui
pkill -f "react-scripts"
REACT_APP_API_URL="http://localhost:3000" PORT=3002 npm start
```

### **Step 4: Manual Test**
Open the debug page I created: **http://localhost:3002/../debug-network.html**
- This will test Fetch, Axios, and CORS directly in your browser

---

## **🚨 Common Issues & Fixes**

### **Issue A: "Network Error" / "Failed to fetch"**
**Cause**: CORS or server not responding  
**Fix**: Restart both services:
```bash
# Terminal 1 - Backend:
cd /Users/ronnytzur/getapp-workflows  
npm run start:dev

# Terminal 2 - Frontend:
cd /Users/ronnytzur/getapp-workflows/test-ui
REACT_APP_API_URL="http://localhost:3000" PORT=3002 npm start
```

### **Issue B: "Cannot GET /" on http://localhost:3002**
**Cause**: React dev server not fully started  
**Fix**: Wait 30 seconds for "webpack compiled successfully" message

### **Issue C: API calls to wrong URL**
**Cause**: Environment variable not set  
**Fix**: Check in browser console:
```javascript
console.log('API Base URL:', process.env.REACT_APP_API_URL || 'http://localhost:3000')
```

---

## **✅ Expected Working State**

**Backend Health Check**: http://localhost:3000/api/workflow/health
```json
{
  "status": "ok",
  "version": "1.97.1", 
  "n8nUrl": "https://n8n.apps.getapp.sh"
}
```

**Frontend UI**: http://localhost:3002  
Should show Material-UI interface with tabs: Workflow, Execution, Health, etc.

**Health Tab Button**: Should show green notification "Health check successful!" and display n8n connection details.

---

## **🔍 Advanced Debugging**

### Browser Console Commands:
```javascript
// Test API directly
fetch('http://localhost:3000/api/workflow/health').then(r=>r.json()).then(console.log)

// Check axios configuration
console.log('Axios defaults:', axios.defaults)

// Check current API base URL
console.log('API Base:', process.env.REACT_APP_API_URL)
```

### Terminal Commands:
```bash
# Check what's running on ports
lsof -i :3000 -i :3002

# Test backend directly
curl http://localhost:3000/api/workflow/health | jq .

# Test CORS
curl -H "Origin: http://localhost:3002" http://localhost:3000/api/workflow/health
```

---

## **📞 If Still Not Working**

**Next steps to try:**
1. Clear browser cache and cookies
2. Try in an incognito/private window
3. Try a different browser
4. Check if firewall/antivirus is blocking local connections
5. Restart your computer (sometimes helps with port binding issues)

**Report back with:**
- Exact error message from browser console
- Network tab screenshot showing failed request
- Output from the debug page: http://localhost:3002/../debug-network.html 