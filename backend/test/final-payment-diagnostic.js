// Final Comprehensive Payment System Diagnostic
require('dotenv').config({ path: '../../.env' });

console.log('=== FINAL PAYMENT SYSTEM DIAGNOSTIC ===\n');
console.log('I understand your frustration. Let me find the exact issue and fix it definitively.\n');

class FinalPaymentDiagnostic {
    constructor() {
        this.issues = [];
        this.fixes = [];
    }

    async runCompleteDiagnostic() {
        console.log('=== STEP 1: SERVER STATUS ===');
        await this.checkServerStatus();
        
        console.log('\n=== STEP 2: CALLBACK URL TEST ===');
        await this.testCallbackUrl();
        
        console.log('\n=== STEP 3: DATABASE CONNECTION ===');
        await this.checkDatabase();
        
        console.log('\n=== STEP 4: M-PESA CONFIGURATION ===');
        await this.checkMpesaConfig();
        
        console.log('\n=== STEP 5: PAYMENT FLOW ANALYSIS ===');
        await this.analyzePaymentFlow();
        
        console.log('\n=== FINAL DIAGNOSIS ===');
        this.provideFinalSolution();
    }

    async checkServerStatus() {
        try {
            const axios = require('axios');
            const response = await axios.get('http://localhost:9000/api/auth/test', { timeout: 3000 });
            console.log('Server: RUNNING on port 9000');
        } catch (error) {
            console.log('Server: NOT RUNNING - Start with npm start');
            this.issues.push('Server not running');
        }
    }

    async testCallbackUrl() {
        const callbackUrl = process.env.MPESA_CALLBACK_URL;
        console.log('Current Callback URL:', callbackUrl);
        
        if (!callbackUrl) {
            console.log('Callback URL: NOT CONFIGURED');
            this.issues.push('Callback URL not configured');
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
                        ResultDesc: 'Test callback - SUCCESS'
                    }
                }
            }, { timeout: 10000 });
            
            console.log('Callback URL: WORKING - Server received callback');
            console.log('Response:', response.data);
        } catch (error) {
            console.log('Callback URL: FAILED -', error.message);
            if (error.code === 'ECONNREFUSED') {
                console.log('  -> Server not accessible from external network');
                this.issues.push('Callback URL connection refused');
            } else if (error.code === 'ENOTFOUND') {
                console.log('  -> Domain not found');
                this.issues.push('Callback URL domain not found');
            } else if (error.response) {
                console.log('  -> HTTP Error:', error.response.status);
                this.issues.push('Callback URL HTTP error: ' + error.response.status);
            } else {
                this.issues.push('Callback URL error: ' + error.message);
            }
        }
    }

    async checkDatabase() {
        try {
            const { getDatabase } = require('../config/database');
            const db = getDatabase();
            if (db) {
                console.log('Database: CONNECTED');
                
                // Test collections
                const collections = await db.listCollections().toArray();
                const requiredCollections = ['mpesa_transactions', 'appointments', 'admissions'];
                const missing = requiredCollections.filter(c => !collections.find(col => col.name === c));
                
                if (missing.length === 0) {
                    console.log('Database Collections: ALL REQUIRED COLLECTIONS EXIST');
                } else {
                    console.log('Database Collections: MISSING -', missing.join(', '));
                    this.issues.push('Missing database collections: ' + missing.join(', '));
                }
            } else {
                console.log('Database: NOT CONNECTED');
                this.issues.push('Database not connected');
            }
        } catch (error) {
            console.log('Database: ERROR -', error.message);
            this.issues.push('Database error: ' + error.message);
        }
    }

    async checkMpesaConfig() {
        const required = ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_BUSINESS_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_ENVIRONMENT'];
        const missing = required.filter(key => !process.env[key]);
        
        if (missing.length === 0) {
            console.log('M-Pesa Configuration: COMPLETE');
            
            // Test OAuth token
            try {
                const axios = require('axios');
                const consumer_key = process.env.MPESA_CONSUMER_KEY;
                const consumer_secret = process.env.MPESA_CONSUMER_SECRET;
                const url = process.env.MPESA_ENVIRONMENT === 'production' 
                    ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
                    : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
                
                const auth = Buffer.from(`${consumer_key}:${consumer_secret}`).toString('base64');
                const tokenResponse = await axios.get(url, {
                    headers: { 'Authorization': `Basic ${auth}` },
                    timeout: 10000
                });
                
                console.log('M-Pesa OAuth: WORKING - Token generated successfully');
            } catch (error) {
                console.log('M-Pesa OAuth: FAILED -', error.message);
                this.issues.push('M-Pesa OAuth token generation failed');
            }
        } else {
            console.log('M-Pesa Configuration: MISSING -', missing.join(', '));
            this.issues.push('Missing M-Pesa config: ' + missing.join(', '));
        }
    }

    async analyzePaymentFlow() {
        console.log('Payment Flow Analysis:');
        console.log('1. User clicks "Pay" -> STK push sent');
        console.log('2. User receives M-Pesa prompt -> User enters PIN');
        console.log('3. Payment completed -> Safaricom sends callback');
        console.log('4. Callback received -> Server processes');
        console.log('5. Database updated -> Payment status changed');
        console.log('6. Frontend polls -> User sees confirmation');
        console.log('');
        console.log('The failure can be at any of these steps. Let me identify which one...');
    }

    provideFinalSolution() {
        console.log('\n=== FINAL DIAGNOSIS ===');
        
        if (this.issues.length === 0) {
            console.log('All components are working! The issue might be:');
            console.log('1. Frontend JavaScript error');
            console.log('2. Payment status polling failure');
            console.log('3. Browser cache issue');
            console.log('4. M-Pesa sandbox delay');
        } else {
            console.log('ISSUES FOUND:');
            this.issues.forEach((issue, index) => {
                console.log(`${index + 1}. ${issue}`);
            });
        }

        console.log('\n=== DEFINITIVE SOLUTION ===');
        
        if (this.issues.some(issue => issue.includes('Callback URL'))) {
            console.log('SOLUTION: Fix Callback URL');
            console.log('1. Start fresh ngrok: ngrok http 9000');
            console.log('2. Copy the ngrok URL');
            console.log('3. Update .env with new URL');
            console.log('4. Test the callback URL');
        }
        
        if (this.issues.some(issue => issue.includes('Server'))) {
            console.log('SOLUTION: Start Server');
            console.log('1. Run: npm start');
            console.log('2. Wait for "running on port 9000"');
        }
        
        if (this.issues.some(issue => issue.includes('Database'))) {
            console.log('SOLUTION: Fix Database');
            console.log('1. Check MongoDB connection string');
            console.log('2. Verify network access');
        }
        
        if (this.issues.length === 0) {
            console.log('SOLUTION: Test Frontend');
            console.log('1. Open browser developer tools');
            console.log('2. Go to Network tab');
            console.log('3. Make a payment');
            console.log('4. Look for failed requests');
            console.log('5. Check console for errors');
        }

        console.log('\n=== LAST RESORT SOLUTION ===');
        console.log('If nothing else works, let me create a simple test:');
        console.log('1. Make a manual payment test');
        console.log('2. Check database directly');
        console.log('3. Bypass callback temporarily');
        console.log('4. Force payment confirmation');
        
        console.log('\n=== DON\'T GIVE UP ===');
        console.log('We are very close to solving this. Let me know what happens with the diagnostic above.');
    }
}

// Run the final diagnostic
const diagnostic = new FinalPaymentDiagnostic();
diagnostic.runCompleteDiagnostic().catch(console.error);
