// Payment Failed Diagnostic - After Successful Payment
require('dotenv').config({ path: '../../.env' });

console.log('=== PAYMENT FAILED DIAGNOSTIC ===\n');

console.log('ISSUE: User gets "Payment failed. Please try again" after paying');
console.log('This means STK push works, but payment verification fails\n');

class PaymentFailedDiagnostic {
    constructor() {
        this.serverRunning = false;
        this.callbackWorking = false;
        this.ngrokWorking = false;
    }

    async runDiagnostic() {
        console.log('=== DIAGNOSTIC STEPS ===\n');
        
        await this.checkServerStatus();
        await this.checkCallbackEndpoint();
        await this.checkNgrokUrl();
        await this.checkDatabaseConnection();
        await this.analyzePaymentFlow();
        
        this.printSolution();
    }

    async checkServerStatus() {
        try {
            const axios = require('axios');
            const response = await axios.get('http://localhost:9000/api/auth/test', { timeout: 3000 });
            this.serverRunning = true;
            console.log('1. Server Status: RUNNING');
        } catch (error) {
            this.serverRunning = false;
            console.log('1. Server Status: NOT RUNNING');
        }
    }

    async checkCallbackEndpoint() {
        if (!this.serverRunning) {
            console.log('2. Callback Endpoint: CANNOT TEST (server not running)');
            return;
        }

        try {
            const axios = require('axios');
            const response = await axios.post('http://localhost:9000/api/mpesa/callback', {
                Body: {
                    stkCallback: {
                        MerchantRequestID: 'test-' + Date.now(),
                        CheckoutRequestID: 'test-' + Date.now(),
                        ResultCode: '0',
                        ResultDesc: 'Test callback'
                    }
                }
            }, { timeout: 5000 });
            
            this.callbackWorking = true;
            console.log('2. Callback Endpoint: WORKING');
        } catch (error) {
            this.callbackWorking = false;
            console.log('2. Callback Endpoint: NOT WORKING - ' + error.message);
        }
    }

    async checkNgrokUrl() {
        const callbackUrl = process.env.MPESA_CALLBACK_URL;
        if (!callbackUrl) {
            console.log('3. Ngrok URL: NOT CONFIGURED');
            return;
        }

        try {
            const axios = require('axios');
            const response = await axios.post(callbackUrl, {
                Body: {
                    stkCallback: {
                        MerchantRequestID: 'test-' + Date.now(),
                        CheckoutRequestID: 'test-' + Date.now(),
                        ResultCode: '0',
                        ResultDesc: 'Test callback'
                    }
                }
            }, { timeout: 5000 });
            
            this.ngrokWorking = true;
            console.log('3. Ngrok URL: WORKING');
        } catch (error) {
            this.ngrokWorking = false;
            console.log('3. Ngrok URL: NOT WORKING - ' + error.message);
        }
    }

    async checkDatabaseConnection() {
        try {
            const { getDatabase } = require('../config/database');
            const db = getDatabase();
            if (db) {
                console.log('4. Database: CONNECTED');
            } else {
                console.log('4. Database: NOT CONNECTED');
            }
        } catch (error) {
            console.log('4. Database: ERROR - ' + error.message);
        }
    }

    async analyzePaymentFlow() {
        console.log('\n=== PAYMENT FLOW ANALYSIS ===\n');
        
        console.log('What happens when you pay:');
        console.log('1. User clicks "Pay"');
        console.log('2. STK push sent to phone');
        console.log('3. User enters PIN and pays');
        console.log('4. Safaricom sends callback to ngrok URL');
        console.log('5. Server processes callback');
        console.log('6. Database updated');
        console.log('7. Frontend polls for payment status');
        console.log('8. User sees result\n');
        
        console.log('The "Payment failed" message means:');
        console.log('- Either step 4 (callback) is failing');
        console.log('- Or step 7 (polling) is failing');
        console.log('- Or step 5 (processing) is failing');
    }

    printSolution() {
        console.log('\n=== SOLUTION ===\n');
        
        if (!this.serverRunning) {
            console.log('SERVER NOT RUNNING:');
            console.log('1. Start server: npm start');
            console.log('2. Wait for "running on port 9000" message');
            return;
        }
        
        if (!this.callbackWorking) {
            console.log('CALLBACK ENDPOINT NOT WORKING:');
            console.log('1. Check if /api/mpesa/callback route exists');
            console.log('2. Verify server.js includes M-Pesa routes');
            console.log('3. Check server logs for callback errors');
            return;
        }
        
        if (!this.ngrokWorking) {
            console.log('NGROK URL NOT WORKING:');
            console.log('1. Start fresh ngrok: ngrok http 9000');
            console.log('2. Update .env with new ngrok URL');
            console.log('3. Test ngrok URL accessibility');
            return;
        }
        
        console.log('ALL COMPONENTS WORKING - CHECK FRONTEND:');
        console.log('1. Open browser developer tools');
        console.log('2. Go to Network tab');
        console.log('3. Make a payment');
        console.log('4. Look for failed requests');
        console.log('5. Check console for JavaScript errors');
        
        console.log('\n=== SPECIFIC CHECKS ===\n');
        
        console.log('Check these in browser:');
        console.log('- /api/mpesa/stkpush request (should succeed)');
        console.log('- /api/appointments/payment-status/[id] requests');
        console.log('- Any JavaScript errors in console');
        console.log('- Network request failures');
        
        console.log('\n=== SERVER LOGS ===\n');
        
        console.log('Monitor server for:');
        console.log('- M-Pesa callback requests');
        console.log('- Database update operations');
        console.log('- Error messages during callback processing');
        
        console.log('\n=== QUICK TEST ===\n');
        
        console.log('Test callback manually:');
        console.log('curl -X POST http://localhost:9000/api/mpesa/callback');
        console.log('-H "Content-Type: application/json"');
        console.log('-d \'{"Body":{"stkCallback":{"ResultCode":"0","ResultDesc":"Success"}}}\'');
    }
}

// Run diagnostic
const diagnostic = new PaymentFailedDiagnostic();
diagnostic.runDiagnostic().catch(console.error);
