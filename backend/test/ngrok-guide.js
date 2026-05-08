// Step-by-Step Ngrok Guide
console.log('=== STEP-BY-STEP NGROK GUIDE ===\n');

console.log('I understand your confusion! Let me guide you properly.\n');

console.log('STEP 1: CHECK CURRENT STATUS');
console.log('You said ngrok gives you the same URL as in .env file.');
console.log('This is actually GOOD - it means the tunnel is working!');
console.log('The issue might be something else.\n');

console.log('STEP 2: TEST THE CURRENT NGROK URL');
console.log('Let me test if your current ngrok URL is actually working:');

const axios = require('axios');
const fs = require('fs');

async function testCurrentNgrok() {
    try {
        // Read current callback URL from .env
        const envPath = '../../.env';
        const envContent = fs.readFileSync(envPath, 'utf8');
        const callbackMatch = envContent.match(/MPESA_CALLBACK_URL=(.+)/);
        
        if (callbackMatch) {
            const callbackUrl = callbackMatch[1];
            console.log('Current Callback URL:', callbackUrl);
            
            // Test the callback URL
            try {
                const response = await axios.post(callbackUrl, {
                    Body: {
                        stkCallback: {
                            MerchantRequestID: 'test-' + Date.now(),
                            CheckoutRequestID: 'test-' + Date.now(),
                            ResultCode: '0',
                            ResultDesc: 'Test callback'
                        }
                    }
                }, { timeout: 10000 });
                
                console.log('SUCCESS: Callback URL is working!');
                console.log('Response:', response.data);
                console.log('');
                console.log('This means the issue is NOT the ngrok URL!');
                console.log('The issue might be:');
                console.log('1. Safaricom is not sending callbacks');
                console.log('2. The CheckoutRequestID doesn\'t match');
                console.log('3. There\'s a timing issue');
                
            } catch (error) {
                console.log('ISSUE: Callback URL is NOT working');
                console.log('Error:', error.message);
                console.log('');
                console.log('This means the ngrok tunnel is not accessible.');
                console.log('We need to fix the ngrok tunnel.');
            }
        } else {
            console.log('ERROR: Could not find callback URL in .env file');
        }
    } catch (error) {
        console.log('Error reading .env file:', error.message);
    }
    
    console.log('\n=== STEP 3: WHAT TO DO NEXT ===\n');
    
    console.log('IF THE CALLBACK URL IS WORKING:');
    console.log('1. The ngrok tunnel is fine');
    console.log('2. The issue is with Safaricom not sending callbacks');
    console.log('3. Try making a payment and watch server logs');
    console.log('4. Look for "M-Pesa callback received" messages');
    console.log('');
    
    console.log('IF THE CALLBACK URL IS NOT WORKING:');
    console.log('1. The ngrok tunnel needs to be fixed');
    console.log('2. Kill ngrok: taskkill /f /im ngrok.exe');
    console.log('3. Start fresh ngrok: ngrok http 9000');
    console.log('4. Copy the new URL (even if it\'s the same)');
    console.log('5. Test the URL again');
    console.log('');
    
    console.log('=== STEP 4: TROUBLESHOOTING ===\n');
    
    console.log('If callbacks are still not working:');
    console.log('1. Check if ngrok shows "online" status');
    console.log('2. Check if the ngrok URL works in browser');
    console.log('3. Look for any firewall blocking ngrok');
    console.log('4. Try using a different port (9001)');
    console.log('');
    
    console.log('=== STEP 5: ALTERNATIVE SOLUTION ===\n');
    
    console.log('If ngrok continues to have issues:');
    console.log('1. Use localtunnel: npx localtunnel --port 9000');
    console.log('2. Use webhook.site for testing');
    console.log('3. Deploy to a public server temporarily');
    console.log('');
    
    console.log('The key is to find out WHY the callbacks are not being received.');
    console.log('Let me test your current setup first...');
}

// Run the test
testCurrentNgrok().catch(console.error);
