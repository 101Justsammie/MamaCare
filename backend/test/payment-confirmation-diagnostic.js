// Payment Confirmation Diagnostic Tool
require('dotenv').config({ path: '../../.env' });

console.log('=== PAYMENT CONFIRMATION DIAGNOSTIC ===\n');

class PaymentConfirmationDiagnostic {
    constructor() {
        this.issues = [];
        this.fixes = [];
    }

    async runDiagnostic() {
        console.log('Analyzing payment confirmation issues...\n');
        
        await this.checkServerStatus();
        await this.checkCallbackUrl();
        await this.checkDatabaseConnection();
        await this.checkMpesaService();
        await this.checkPaymentFlow();
        
        this.printResults();
    }

    async checkServerStatus() {
        try {
            const axios = require('axios');
            const response = await axios.get('http://localhost:9000/api/auth/test', { timeout: 3000 });
            this.issues.push('Server: RUNNING');
        } catch (error) {
            this.issues.push('Server: NOT RUNNING - Start server with npm start');
        }
    }

    async checkCallbackUrl() {
        const callbackUrl = process.env.MPESA_CALLBACK_URL;
        if (!callbackUrl) {
            this.issues.push('Callback URL: NOT CONFIGURED');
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
            
            this.issues.push('Callback URL: ACCESSIBLE');
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                this.issues.push('Callback URL: CONNECTION REFUSED - Server not accessible');
            } else if (error.code === 'ENOTFOUND') {
                this.issues.push('Callback URL: DOMAIN NOT FOUND - Ngrok URL invalid');
            } else if (error.response && error.response.status === 404) {
                this.issues.push('Callback URL: 404 ERROR - Endpoint not found');
            } else {
                this.issues.push('Callback URL: ERROR - ' + error.message);
            }
        }
    }

    async checkDatabaseConnection() {
        try {
            const { getDatabase } = require('../config/database');
            const db = getDatabase();
            if (db) {
                this.issues.push('Database: CONNECTED');
            } else {
                this.issues.push('Database: NOT CONNECTED');
            }
        } catch (error) {
            this.issues.push('Database: ERROR - ' + error.message);
        }
    }

    async checkMpesaService() {
        const required = ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_BUSINESS_SHORTCODE', 'MPESA_PASSKEY'];
        const missing = required.filter(key => !process.env[key]);
        
        if (missing.length === 0) {
            this.issues.push('M-Pesa Config: COMPLETE');
        } else {
            this.issues.push('M-Pesa Config: MISSING - ' + missing.join(', '));
        }
    }

    async checkPaymentFlow() {
        console.log('Checking payment flow components...\n');
        
        // Check if payment status endpoint exists
        try {
            const axios = require('axios');
            await axios.get('http://localhost:9000/api/appointments/payment-status/test-id', {
                headers: { 'Authorization': 'Bearer test-token' }
            }).catch(error => {
                if (error.response && error.response.status === 401) {
                    this.issues.push('Payment Status Endpoint: EXISTS (auth required)');
                } else {
                    this.issues.push('Payment Status Endpoint: ERROR - ' + error.message);
                }
            });
        } catch (error) {
            this.issues.push('Payment Status Endpoint: NOT ACCESSIBLE');
        }
    }

    printResults() {
        console.log('=== DIAGNOSTIC RESULTS ===\n');
        
        this.issues.forEach(issue => {
            console.log(issue);
        });
        
        console.log('\n=== PAYMENT CONFIRMATION FIXES ===\n');
        
        // Create specific fixes based on issues
        if (this.issues.some(issue => issue.includes('NOT RUNNING'))) {
            console.log('1. START SERVER:');
            console.log('   npm start');
        }
        
        if (this.issues.some(issue => issue.includes('DOMAIN NOT FOUND') || issue.includes('CONNECTION REFUSED'))) {
            console.log('2. FIX NGROK:');
            console.log('   taskkill /f /im ngrok.exe');
            console.log('   ngrok http 9000 --subdomain mamacare' + Math.floor(Math.random() * 10000));
            console.log('   Update .env with new URL');
        }
        
        if (this.issues.some(issue => issue.includes('404 ERROR'))) {
            console.log('3. VERIFY ENDPOINT:');
            console.log('   Check if /api/mpesa/callback route exists');
            console.log('   Verify server routes are properly configured');
        }
        
        console.log('\n=== COMPLETE PAYMENT TEST ===');
        console.log('To test the complete payment flow:');
        console.log('1. Make sure server is running on port 9000');
        console.log('2. Make sure ngrok tunnel is active');
        console.log('3. Test callback URL accessibility');
        console.log('4. Make a booking payment on website');
        console.log('5. Monitor for payment confirmation');
        
        console.log('\n=== EXPECTED PAYMENT FLOW ===');
        console.log('1. User clicks "Pay"');
        console.log('2. STK push sent to phone');
        console.log('3. User enters PIN');
        console.log('4. Safaricom sends callback to ngrok URL');
        console.log('5. Server processes callback');
        console.log('6. Database updated');
        console.log('7. User sees success confirmation');
        
        console.log('\n=== DEBUGGING STEPS ===');
        console.log('If still no confirmation:');
        console.log('1. Check browser console for JavaScript errors');
        console.log('2. Check server logs for callback processing');
        console.log('3. Verify payment status polling is working');
        console.log('4. Test with a real M-Pesa number');
    }
}

// Run diagnostic
const diagnostic = new PaymentConfirmationDiagnostic();
diagnostic.runDiagnostic().catch(console.error);
