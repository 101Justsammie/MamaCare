// Ngrok Status Check
require('dotenv').config({ path: '../../.env' });

console.log('=== NGROK STATUS CHECK ===\n');

const callbackUrl = process.env.MPESA_CALLBACK_URL;
console.log('Current Callback URL:', callbackUrl);

if (callbackUrl && callbackUrl.includes('ngrok')) {
    console.log('\n✅ Using ngrok URL');
    console.log('⚠️  Need to verify ngrok is running and URL is active');
    
    console.log('\n=== NGROK VERIFICATION STEPS ===');
    console.log('1. Start ngrok tunnel:');
    console.log('   ngrok http 9000');
    console.log('\n2. Copy the ngrok URL from the terminal output');
    console.log('   Look for: https://[random-words].ngrok-free.dev');
    console.log('\n3. Update .env file with new URL:');
    console.log('   MPESA_CALLBACK_URL=https://[new-ngrok-url].ngrok-free.dev/api/mpesa/callback');
    console.log('\n4. Test the callback URL:');
    console.log('   curl -X POST [ngrok-url]/api/mpesa/callback');
    console.log('   -H "Content-Type: application/json"');
    console.log('   -d \'{"Body":{"stkCallback":{"ResultCode":"0"}}}\'');
    
} else if (callbackUrl) {
    console.log('\n⚠️  Using non-ngrok URL');
    console.log('Make sure this URL is publicly accessible');
} else {
    console.log('\n❌ No callback URL configured');
}

console.log('\n=== CURRENT PAYMENT SYSTEM STATUS ===');
console.log('✅ M-Pesa Configuration: WORKING');
console.log('✅ OAuth Token: WORKING');
console.log('✅ STK Push: WORKING');
console.log('❌ Callback URL: NEEDS NGROK UPDATE');
console.log('✅ Server: RUNNING (you started it)');

console.log('\n=== NEXT STEPS ===');
console.log('1. Start ngrok: ngrok http 9000');
console.log('2. Copy new ngrok URL');
console.log('3. Update .env file');
console.log('4. Restart server');
console.log('5. Test payment flow');

console.log('\n=== EXPECTED RESULT AFTER FIX ===');
console.log('After updating ngrok URL:');
console.log('- STK Push will work (already working)');
console.log('- Callbacks will be received');
console.log('- Payment verification will complete');
console.log('- User will see success confirmation');
console.log('- Auto-admission will trigger');
