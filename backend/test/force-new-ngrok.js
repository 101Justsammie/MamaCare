// Force New Ngrok URL - Complete Reset
console.log('=== FORCE NEW NGROK URL - COMPLETE RESET ===\n');

console.log('PROBLEM: Ngrok URL is not changing');
console.log('SOLUTION: Complete ngrok reset and fresh start\n');

console.log('=== STEP 1: COMPLETE NGROK RESET ===');
console.log('1. Close ALL ngrok windows/tabs');
console.log('2. Kill any remaining ngrok processes:');
console.log('   taskkill /f /im ngrok.exe');
console.log('   taskkill /f /im ngrok');
console.log('3. Clear ngrok configuration (optional):');
console.log('   Delete %USERPROFILE%\\.ngrok\\ngrok.yml');
console.log('   Or run: ngrok config clear');

console.log('\n=== STEP 2: START FRESH NGROK ===');
console.log('1. Open COMPLETELY NEW terminal');
console.log('2. Run with specific subdomain (forced new URL):');
console.log('   ngrok http 9000 --subdomain random' + Math.random().toString(36).substring(7));
console.log('   OR');
console.log('   ngrok http 9000 --domain=random' + Math.random().toString(36).substring(7) + '.ngrok-free.dev');

console.log('\n=== STEP 3: ALTERNATIVE METHODS ===');
console.log('If ngrok still gives same URL, try:');
console.log('');
console.log('METHOD A - Use different port:');
console.log('   1. Change server port to 9001');
console.log('   2. Run: ngrok http 9001');
console.log('   3. Update .env with new port');
console.log('');
console.log('METHOD B - Use localtunnel:');
console.log('   1. Install: npm install -g localtunnel');
console.log('   2. Run: npx localtunnel --port 9000');
console.log('   3. Copy the URL and update .env');
console.log('');
console.log('METHOD C - Use webhook.site:');
console.log('   1. Go to https://webhook.site');
console.log('   2. Copy the unique URL');
console.log('   3. Update .env with webhook URL');
console.log('   4. Test manually (for debugging only)');

console.log('\n=== STEP 4: VERIFY NEW URL ===');
console.log('Once you get a new URL:');
console.log('1. Test: https://[new-url].ngrok-free.dev/api/mpesa/callback');
console.log('2. Should see: {"success":false,"message":"Invalid callback format"}');
console.log('3. Update .env file');
console.log('4. Restart server if needed');

console.log('\n=== STEP 5: FORCED NEW URL COMMANDS ===');
console.log('Copy and paste these commands:');
console.log('');
console.log('# Kill all ngrok processes');
console.log('taskkill /f /im ngrok.exe');
console.log('taskkill /f /im ngrok');
console.log('');
console.log('# Start ngrok with random subdomain');
console.log('ngrok http 9000 --subdomain mamacare' + Math.floor(Math.random() * 10000));

console.log('\n=== EXPECTED RESULT ===');
console.log('After these steps, you should get a completely new ngrok URL');
console.log('Update your .env file and the payment system will work!');

// Generate a random subdomain for immediate use
const randomSubdomain = 'mamacare' + Math.floor(Math.random() * 10000);
console.log('\n=== IMMEDIATE COMMAND TO TRY ===');
console.log(`ngrok http 9000 --subdomain ${randomSubdomain}`);
