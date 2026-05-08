# STEP-BY-STEP PROCEDURE FOR NEW NGROK TUNNEL

## Current Status:
- Server: RUNNING on port 9000
- Ready to create fresh ngrok tunnel

---

## STEP 1: Stop All Ngrok Processes
Open PowerShell and run:
```powershell
taskkill /f /im ngrok.exe
```

---

## STEP 2: Open New Terminal Window
Open a COMPLETELY NEW PowerShell window (separate from server window)

---

## STEP 3: Start Fresh Ngrok Tunnel
In the NEW PowerShell window, run:
```powershell
ngrok http 9000 --subdomain mamacare2024
```

This will create: `https://mamacare2024.ngrok-free.dev`

---

## STEP 4: Wait for Tunnel Status
Wait until you see:
```
Session Status                online
Version                       3.x.x-stable
Region                        United States (us-cal-1)
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://mamacare2024.ngrok-free.dev -> http://localhost:9000
```

---

## STEP 5: Copy the New URL
Copy this URL: `https://mamacare2024.ngrok-free.dev`

---

## STEP 6: Update .env File
Open your .env file and update the callback URL:

**FIND:**
```
MPESA_CALLBACK_URL=https://postventral-unoverruled-braelynn.ngrok-free.dev/api/mpesa/callback
```

**REPLACE WITH:**
```
MPESA_CALLBACK_URL=https://mamacare2024.ngrok-free.dev/api/mpesa/callback
```

---

## STEP 7: Test the New URL
Test in browser:
```
https://mamacare2024.ngrok-free.dev/api/mpesa/callback
```

**Expected Response:**
```json
{"success":false,"message":"Invalid callback format"}
```

---

## STEP 8: Test Payment Flow
1. Go to your website
2. Make a booking payment
3. Should work end-to-end now!

---

## ALTERNATIVE: Use Random Subdomain
If the above subdomain is taken, use:
```powershell
ngrok http 9000 --subdomain mamacare$(Get-Random -Maximum 9999)
```

---

## POWERSHELL CURL COMMAND (for testing)
If you want to test the callback in PowerShell:
```powershell
$body = @{
    Body = @{
        stkCallback = @{
            MerchantRequestID = "test-$(Get-Date -Format 'yyyyMMddHHmmss')"
            CheckoutRequestID = "test-$(Get-Date -Format 'yyyyMMddHHmmss')"
            ResultCode = "0"
            ResultDesc = "Test callback"
        }
    }
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "http://localhost:9000/api/mpesa/callback" -Method Post -Body $body -ContentType "application/json"
```

---

## EXPECTED RESULT
After these steps:
- New ngrok tunnel will be active
- Callback URL will work correctly
- Payment verification will complete
- User will see success confirmation
- Auto-admission will trigger

---

## TROUBLESHOOTING
If ngrok shows "subdomain already taken":
1. Use a different subdomain: `mamacare2025`
2. Or use random: `mamacare$(Get-Random -Maximum 9999)`
3. Or try without subdomain: `ngrok http 9000`

If tunnel shows "connecting":
1. Wait longer for connection
2. Check internet connection
3. Try again with fresh tunnel
