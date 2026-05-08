# Production Payment Verification Fix - Deployment Guide

## Problem Identified
The live website payment verification is failing because it's using an ngrok URL for M-Pesa callbacks, which is designed for development only.

## Root Cause
- **Current Callback URL**: `https://postventral-unoverruled-braelynn.ngrok-free.dev/api/callback`
- **Issue**: Ngrok URLs expire and are not reliable for production
- **Impact**: M-Pesa callbacks fail, payment verification breaks

## Solution Implemented

### 1. Updated Callback URL
**From (Development):**
```
MPESA_CALLBACK_URL=https://postventral-unoverruled-braelynn.ngrok-free.dev/api/callback
```

**To (Production):**
```
MPESA_CALLBACK_URL=https://mamacare-hospital.com/api/mpesa/callback
```

### 2. Production Callback URL Requirements
- **HTTPS Required**: M-Pesa only accepts HTTPS URLs
- **Public Domain**: Must be accessible from external networks
- **Correct Path**: `/api/mpesa/callback` endpoint
- **SSL Certificate**: Valid SSL certificate for HTTPS

## Deployment Steps

### Step 1: Update Environment Variables
1. **Copy the updated .env file** to production server
2. **Verify all M-Pesa variables** are correctly set:
   ```bash
   MPESA_CONSUMER_KEY=mU5NFAxVFA0Xpg6AUqk7YiWZgNLywIZ253cWhXzGjaMkQAlZ
   MPESA_CONSUMER_SECRET=RuSq7e6tfcRIViPK33dpghBjApNbKeYd92AgDxIiKnNSbDuRNh0JjA8vcwFoPRu1
   MPESA_BUSINESS_SHORTCODE=174379
   MPESA_PASSKEY=bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919
   MPESA_ENVIRONMENT=sandbox
   MPESA_CALLBACK_URL=https://mamacare-hospital.com/api/mpesa/callback
   ```

### Step 2: Restart Backend Server
```bash
# Stop the current server process
pm2 stop all
# or
pkill -f "node.*app.js"

# Start the server with new configuration
cd /path/to/backend
pm2 start app.js --name "mamacare-backend"
# or
node app.js
```

### Step 3: Verify Callback URL Accessibility
1. **Open the callback URL** in browser:
   ```
   https://mamacare-hospital.com/api/mpesa/callback
   ```
2. **Expected Response**:
   ```json
   {"success": false, "message": "Invalid callback format"}
   ```
3. **If you see this response**, the endpoint is accessible

### Step 4: Test Payment Flow
1. **Go to the live website**
2. **Make a test booking payment**
3. **Verify the payment confirmation works**
4. **Check server logs** for callback processing

### Step 5: Monitor Callback Processing
**Check server logs for:**
```
M-Pesa callback received for CheckoutRequestID: xxx
Payment status updated to: completed
Appointment payment status updated to: paid
Automatic bed assignment completed
```

## Troubleshooting

### Issue 1: Callback URL Not Accessible
**Symptoms:**
- Browser shows "Connection refused" or timeout
- Payment verification fails

**Solutions:**
1. **Check if the server is running**: `pm2 status`
2. **Verify the domain points to correct server**: `ping mamacare-hospital.com`
3. **Check firewall settings**: Port 443 (HTTPS) must be open
4. **Verify SSL certificate**: `openssl s_client -connect mamacare-hospital.com:443`

### Issue 2: Environment Variables Not Loaded
**Symptoms:**
- M-Pesa configuration errors
- "Consumer key not found" errors

**Solutions:**
1. **Verify .env file exists**: `ls -la /path/to/backend/.env`
2. **Check file permissions**: `chmod 600 /path/to/backend/.env`
3. **Restart server**: `pm2 restart all`

### Issue 3: HTTPS/SSL Issues
**Symptoms:**
- M-Pesa callbacks fail with SSL errors
- Browser shows "Not Secure" warning

**Solutions:**
1. **Install SSL certificate**: Use Let's Encrypt or purchase SSL cert
2. **Configure HTTPS**: Set up Nginx/Apache with SSL
3. **Test SSL**: `https://www.ssllabs.com/ssltest/`

### Issue 4: Database Connection Issues
**Symptoms:**
- Payment status not updating
- Database errors in logs

**Solutions:**
1. **Check MongoDB connection**: Verify MONGODB_URI is correct
2. **Test database access**: `mongo "mongodb+srv://..."`
3. **Check network connectivity**: Firewall must allow MongoDB access

## Production vs Development Differences

| Aspect | Development | Production |
|--------|-------------|------------|
| Callback URL | Ngrok URL | Live domain |
| Database | Local MongoDB | Remote MongoDB |
| Security | Less strict | HTTPS required |
| Network | Local access | Public access |
| Monitoring | Console logs | File logs + monitoring |

## Verification Checklist

Before going live, verify:
- [ ] Callback URL uses live domain (not ngrok)
- [ ] HTTPS is properly configured
- [ ] SSL certificate is valid
- [ ] Environment variables are loaded
- [ ] Backend server is running
- [ ] Database connection is working
- [ ] Callback endpoint is accessible
- [ ] Payment flow works end-to-end

## Expected Behavior After Fix

1. **User makes payment** on live website
2. **M-Pesa sends callback** to `https://mamacare-hospital.com/api/mpesa/callback`
3. **Backend processes callback** and updates payment status
4. **User sees payment confirmation** and is redirected
5. **Automatic admission** and bed assignment occurs

## Support

If issues persist after deployment:
1. **Check server logs**: `pm2 logs mamacare-backend`
2. **Verify callback URL accessibility**
3. **Test M-Pesa configuration**
4. **Monitor database updates**

---

**Note**: This fix addresses the core issue of payment verification failure on the live website by replacing the development ngrok URL with a production-ready callback URL.
