// Production Callback URL Test
require('dotenv').config({ path: '../../.env' });

console.log('=== PRODUCTION CALLBACK URL TEST ===\n');

// Test the new callback URL configuration
console.log('1. NEW CALLBACK URL CONFIGURATION:');
const callbackUrl = process.env.MPESA_CALLBACK_URL;
console.log('Callback URL:', callbackUrl);

// Verify the callback URL format
if (callbackUrl) {
    console.log('\n2. CALLBACK URL ANALYSIS:');
    
    // Check if it's a proper production URL
    if (callbackUrl.includes('ngrok')) {
        console.log('   STATUS: Still using ngrok (NOT production ready)');
        console.log('   ACTION: Update to live domain');
    } else if (callbackUrl.includes('localhost') || callbackUrl.includes('127.0.0.1')) {
        console.log('   STATUS: Using localhost (NOT production ready)');
        console.log('   ACTION: Update to live domain');
    } else {
        console.log('   STATUS: Using production domain (GOOD)');
        console.log('   DOMAIN:', callbackUrl.split('/')[2]);
        console.log('   PATH:', callbackUrl.split('/').slice(3).join('/'));
        
        // Check if it's HTTPS
        if (callbackUrl.startsWith('https://')) {
            console.log('   HTTPS: YES (Required for M-Pesa)');
        } else {
            console.log('   HTTPS: NO (M-Pesa requires HTTPS)');
        }
        
        // Check if it has the correct path
        if (callbackUrl.includes('/api/mpesa/callback')) {
            console.log('   PATH: Correct (/api/mpesa/callback)');
        } else {
            console.log('   PATH: Incorrect (should be /api/mpesa/callback)');
        }
    }
} else {
    console.log('   STATUS: No callback URL configured');
}

// 3. Production deployment checklist
console.log('\n3. PRODUCTION DEPLOYMENT CHECKLIST:');
console.log('   [ ] Update callback URL to live domain');
console.log('   [ ] Ensure HTTPS is configured');
console.log('   [ ] Test callback URL accessibility');
console.log('   [ ] Verify M-Pesa credentials are production-ready');
console.log('   [ ] Restart server after configuration changes');
console.log('   [ ] Test payment flow on live website');
console.log('   [ ] Monitor callback processing logs');

// 4. Common production callback URL formats
console.log('\n4. EXAMPLE PRODUCTION CALLBACK URLS:');
console.log('   https://yourdomain.com/api/mpesa/callback');
console.log('   https://mamacare.example.org/api/mpesa/callback');
console.log('   https://api.mamacare-hospital.com/api/mpesa/callback');

// 5. Testing the callback URL
console.log('\n5. CALLBACK URL TESTING:');
console.log('   To test if callback URL is working:');
console.log('   1. Open the callback URL in browser');
console.log('   2. Should see: {"success": false, "message": "Invalid callback format"}');
console.log('   3. If you see this, the endpoint is accessible');
console.log('   4. Check network logs for any errors');

console.log('\n=== TEST COMPLETE ===');
console.log('\nNext steps:');
console.log('1. Deploy updated .env file to production server');
console.log('2. Restart the backend server');
console.log('3. Test payment flow on live website');
console.log('4. Monitor server logs for callback processing');
