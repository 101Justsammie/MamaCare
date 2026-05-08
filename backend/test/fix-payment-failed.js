// Fix Payment Failed Issue - Targeted Solution
console.log('=== FIX PAYMENT FAILED ISSUE ===\n');

console.log('PROBLEM: "Payment failed. Please try again" after successful payment');
console.log('CAUSE: Backend payment verification failing\n');

console.log('=== IMMEDIATE ACTIONS ===\n');

console.log('1. VERIFY SERVER IS ACCESSIBLE:');
console.log('   Open browser and test: http://localhost:9000/api/auth/test');
console.log('   Should see: {"success":false,"message":"Route not found"}');
console.log('   If this works, server is accessible\n');

console.log('2. TEST CALLBACK ENDPOINT DIRECTLY:');
console.log('   curl -X POST http://localhost:9000/api/mpesa/callback');
console.log('   -H "Content-Type: application/json"');
console.log('   -d \'{"Body":{"stkCallback":{"ResultCode":"0","ResultDesc":"Success"}}}\'');
console.log('   Expected: {"success":false,"message":"Invalid callback format"}\n');

console.log('3. CHECK NGROK URL:');
console.log('   Current URL:', process.env.MPESA_CALLBACK_URL);
console.log('   Test: curl -X POST [ngrok-url]/api/mpesa/callback');
console.log('   Should get same response as localhost test\n');

console.log('4. MONITOR SERVER LOGS:');
console.log('   Watch server console for:');
console.log('   - M-Pesa callback requests');
console.log('   - Database update operations');
console.log('   - Error messages\n');

console.log('=== MOST LIKELY ISSUES ===\n');

console.log('A. NGROK URL NOT ROUTING:');
console.log('   - Ngrok tunnel not properly connected');
console.log('   - Solution: Start fresh ngrok tunnel');
console.log('   - Update .env with new URL\n');

console.log('B. CALLBACK PROCESSING ERROR:');
console.log('   - Server receives callback but fails to process');
console.log('   - Check server logs for errors');
console.log('   - Verify database operations\n');

console.log('C. FRONTEND POLLING ISSUE:');
console.log('   - Polling requests failing');
console.log('   - Check browser Network tab');
console.log('   - Look for failed /api/appointments/payment-status requests\n');

console.log('=== STEP-BY-STEP FIX ===\n');

console.log('STEP 1: Test localhost callback');
console.log('curl -X POST http://localhost:9000/api/mpesa/callback');
console.log('-H "Content-Type: application/json"');
console.log('-d \'{"Body":{"stkCallback":{"ResultCode":"0"}}}\'\n');

console.log('STEP 2: If localhost works, fix ngrok');
console.log('taskkill /f /im ngrok.exe');
console.log('ngrok http 9000 --subdomain mamacare' + Math.floor(Math.random() * 10000));
console.log('Update .env with new URL\n');

console.log('STEP 3: Test ngrok callback');
console.log('curl -X POST https://[new-ngrok-url].ngrok-free.dev/api/mpesa/callback');
console.log('-H "Content-Type: application/json"');
console.log('-d \'{"Body":{"stkCallback":{"ResultCode":"0"}}}\'\n');

console.log('STEP 4: Test payment flow');
console.log('Make booking payment on website');
console.log('Monitor server logs');
console.log('Check browser console\n');

console.log('=== EXPECTED RESULTS ===\n');

console.log('After fixes:');
console.log('- Callback endpoint should respond correctly');
console.log('- Ngrok should route to localhost');
console.log('- Payment verification should complete');
console.log('- User should see success message');
console.log('- Auto-admission should trigger\n');

console.log('=== IF STILL FAILING ===\n');

console.log('Check browser Network tab for:');
console.log('- Failed /api/mpesa/stkpush requests');
console.log('- Failed /api/appointments/payment-status requests');
console.log('- JavaScript errors in console');
console.log('- Timeout errors\n');

console.log('Check server logs for:');
console.log('- Callback processing errors');
console.log('- Database connection issues');
console.log('- M-Pesa service errors');
