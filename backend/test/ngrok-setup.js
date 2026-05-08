// Ngrok Setup Instructions
console.log('=== NGROK SETUP FOR PAYMENT CALLBACKS ===\n');

console.log('STEP 1: Install ngrok (if not already installed)');
console.log('npm install -g ngrok');
console.log('or download from https://ngrok.com/download\n');

console.log('STEP 2: Start ngrok tunnel');
console.log('ngrok http 9000\n');

console.log('STEP 3: Copy the ngrok URL');
console.log('Look for: https://[random-words].ngrok-free.dev\n');

console.log('STEP 4: Update .env file');
console.log('Replace MPESA_CALLBACK_URL with your new ngrok URL:');
console.log('MPESA_CALLBACK_URL=https://[your-ngrok-url].ngrok-free.dev/api/mpesa/callback\n');

console.log('STEP 5: Restart the server');
console.log('Stop the current server (Ctrl+C)');
console.log('Run: npm start\n');

console.log('STEP 6: Test the payment flow');
console.log('1. Make a booking payment');
console.log('2. Check if callbacks are received');
console.log('3. Verify payment confirmation works\n');

console.log('=== TROUBLESHOOTING ===');
console.log('If ngrok URL still returns 404:');
console.log('- Check if server is running on port 9000');
console.log('- Verify ngrok tunnel is active');
console.log('- Test the callback endpoint directly:');
console.log('  curl -X POST https://your-ngrok-url.ngrok-free.dev/api/mpesa/callback');
console.log('  -H "Content-Type: application/json"');
console.log('  -d \'{"Body":{"stkCallback":{"ResultCode":"0"}}}\'\n');

console.log('=== ALTERNATIVE: LOCAL TESTING ===');
console.log('If ngrok continues to fail, you can:');
console.log('1. Use a different tunneling service (like localtunnel)');
console.log('2. Deploy to a public server temporarily');
console.log('3. Use a webhook testing service like webhook.site\n');

console.log('=== CURRENT PAYMENT STATUS ===');
console.log('M-Pesa STK Push: WORKING');
console.log('Database: WORKING (in main app)');
console.log('Callback URL: NEEDS NGROK UPDATE');
console.log('Payment Verification: WILL WORK once callbacks are fixed\n');
