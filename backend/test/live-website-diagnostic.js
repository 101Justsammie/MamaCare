// Live Website Payment Diagnostic Tool
require('dotenv').config({ path: '../../.env' });

console.log('=== LIVE WEBSITE PAYMENT DIAGNOSTIC ===\n');

// 1. Check if this is running in production vs development
console.log('1. ENVIRONMENT CHECK:');
console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
console.log('MPESA_ENVIRONMENT:', process.env.MPESA_ENVIRONMENT || 'NOT SET');

// 2. Check M-Pesa configuration
console.log('\n2. M-PESA CONFIGURATION:');
console.log('Consumer Key:', process.env.MPESA_CONSUMER_KEY ? 'SET' : 'NOT SET');
console.log('Consumer Secret:', process.env.MPESA_CONSUMER_SECRET ? 'SET' : 'NOT SET');
console.log('Business Shortcode:', process.env.MPESA_BUSINESS_SHORTCODE || 'NOT SET');
console.log('Passkey:', process.env.MPESA_PASSKEY ? 'SET' : 'NOT SET');
console.log('Callback URL:', process.env.MPESA_CALLBACK_URL || 'NOT SET');

// 3. Common live website issues
console.log('\n3. COMMON LIVE WEBSITE PAYMENT ISSUES:');
console.log('   a) Callback URL not accessible from external network');
console.log('   b) Environment variables not loaded in production');
console.log('   c) HTTPS/SSL issues with M-Pesa callbacks');
console.log('   d) CORS issues blocking API requests');
console.log('   e) Database connection issues in production');
console.log('   f) Network firewall blocking M-Pesa callbacks');
console.log('   g) Server restart not applied after configuration changes');

// 4. Callback URL analysis
console.log('\n4. CALLBACK URL ANALYSIS:');
const callbackUrl = process.env.MPESA_CALLBACK_URL;
if (callbackUrl) {
    console.log('Current Callback URL:', callbackUrl);
    
    // Check if it's using ngrok (development) vs live domain
    if (callbackUrl.includes('ngrok')) {
        console.log('   STATUS: Using ngrok (development setup)');
        console.log('   ISSUE: Ngrok URLs expire and may not work in production');
        console.log('   SOLUTION: Use live domain callback URL');
    } else if (callbackUrl.includes('localhost') || callbackUrl.includes('127.0.0.1')) {
        console.log('   STATUS: Using localhost (will not work in production)');
        console.log('   ISSUE: M-Pesa cannot access localhost from external network');
        console.log('   SOLUTION: Use public domain callback URL');
    } else {
        console.log('   STATUS: Using public domain (good for production)');
        console.log('   ACTION: Verify domain is accessible and HTTPS is working');
    }
} else {
    console.log('   STATUS: No callback URL configured');
    console.log('   ISSUE: M-Pesa callbacks will fail');
    console.log('   SOLUTION: Set MPESA_CALLBACK_URL environment variable');
}

// 5. Production vs Development differences
console.log('\n5. PRODUCTION VS DEVELOPMENT DIFFERENCES:');
console.log('   Development:');
console.log('   - Uses ngrok for callback URL');
console.log('   - Local database connection');
console.log('   - Less strict security settings');
console.log('   - Direct file system access');
console.log('');
console.log('   Production:');
console.log('   - Requires public domain callback URL');
console.log('   - Remote database connection');
console.log('   - HTTPS/SSL requirements');
console.log('   - Network security restrictions');

// 6. Quick fixes for live website
console.log('\n6. QUICK FIXES FOR LIVE WEBSITE:');
console.log('   a) Update callback URL to live domain');
console.log('   b) Verify environment variables are loaded on server');
console.log('   c) Test callback URL accessibility');
console.log('   d) Check server logs for callback processing');
console.log('   e) Verify HTTPS certificate is valid');
console.log('   f) Test database connection on live server');
console.log('   g) Restart server after configuration changes');

console.log('\n=== DIAGNOSTIC COMPLETE ===');
console.log('\nMost likely issue: Callback URL configuration for production environment');
console.log('Solution: Update MPESA_CALLBACK_URL to use live domain instead of ngrok');
