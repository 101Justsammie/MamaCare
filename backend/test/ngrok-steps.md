# STEP-BY-STEP NGROK TUNNEL SETUP

## Current Status:
- Server: RUNNING on port 9000
- Old ngrok: STOPPED successfully
- Ready to start new tunnel

---

## STEP 1: Open New Terminal
Open a NEW terminal/command prompt window (separate from your server terminal)

---

## STEP 2: Start Ngrok Tunnel
Run this command in the NEW terminal:
```bash
ngrok http 9000
```

---

## STEP 3: Wait for Tunnel Status
Wait until you see:
```
Session Status                online
Version                       3.x.x-stable
Region                        United States (us-cal-1)
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://[random-words].ngrok-free.dev -> http://localhost:9000
```

---

## STEP 4: Copy the Ngrok URL
Copy the URL from the "Forwarding" line:
```
https://[random-words].ngrok-free.dev
```

---

## STEP 5: Update .env File
Replace the current callback URL in your .env file:

**FROM:**
```
MPESA_CALLBACK_URL=https://postventral-unoverruled-braelynn.ngrok-free.dev/api/mpesa/callback
```

**TO:**
```
MPESA_CALLBACK_URL=https://[YOUR-NEW-NGROK-URL].ngrok-free.dev/api/mpesa/callback
```

---

## STEP 6: Test the New URL
Open your browser and test:
```
https://[YOUR-NEW-NGROK-URL].ngrok-free.dev/api/mpesa/callback
```

**Expected Response:**
```json
{"success":false,"message":"Invalid callback format"}
```

If you see this response, the tunnel is working correctly!

---

## STEP 7: Restart Server (if needed)
If the server needs to reload the new environment:
1. Stop server (Ctrl+C in server terminal)
2. Restart: `npm start`

---

## STEP 8: Test Payment Flow
1. Go to your website
2. Make a booking payment
3. Should work end-to-end now!

---

## TROUBLESHOOTING:
- If ngrok shows "connecting" status, wait longer
- If you get errors, try stopping ngrok and starting again
- Make sure your server stays running on port 9000

---

## EXPECTED RESULT:
After these steps, your payment system will work completely:
- STK Push: Working
- Callback Processing: Working  
- Payment Verification: Working
- Auto-admission: Working
