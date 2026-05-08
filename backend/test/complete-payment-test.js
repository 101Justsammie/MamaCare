// Complete Payment Flow Test
require('dotenv').config({ path: '../../.env' });

console.log('=== COMPLETE PAYMENT FLOW TEST ===\n');

class PaymentFlowTester {
    constructor() {
        this.db = null;
        this.testResults = [];
    }

    async runCompleteTest() {
        console.log('Starting complete payment flow test...\n');
        
        try {
            await this.connectDatabase();
            await this.testMpesaConfiguration();
            await this.testSTKPush();
            await this.testCallbackProcessing();
            await this.testDatabaseUpdates();
            await this.testPaymentStatusEndpoint();
            
            this.printResults();
            
        } catch (error) {
            console.error('Test failed:', error);
        }
    }

    async connectDatabase() {
        try {
            this.db = require('../config/database').getDatabase();
            if (!this.db) {
                throw new Error('Database connection failed');
            }
            this.addResult('Database Connection', 'PASS', 'Connected successfully');
        } catch (error) {
            this.addResult('Database Connection', 'FAIL', error.message);
        }
    }

    async testMpesaConfiguration() {
        console.log('Testing M-Pesa configuration...');
        
        const requiredVars = [
            'MPESA_CONSUMER_KEY',
            'MPESA_CONSUMER_SECRET',
            'MPESA_BUSINESS_SHORTCODE',
            'MPESA_PASSKEY',
            'MPESA_ENVIRONMENT',
            'MPESA_CALLBACK_URL'
        ];
        
        let missing = [];
        requiredVars.forEach(varName => {
            if (!process.env[varName]) {
                missing.push(varName);
            }
        });
        
        if (missing.length === 0) {
            this.addResult('M-Pesa Configuration', 'PASS', 'All variables set');
        } else {
            this.addResult('M-Pesa Configuration', 'FAIL', `Missing: ${missing.join(', ')}`);
        }
    }

    async testSTKPush() {
        console.log('Testing STK Push...');
        
        try {
            const axios = require('axios');
            
            // Test OAuth token
            const consumer_key = process.env.MPESA_CONSUMER_KEY;
            const consumer_secret = process.env.MPESA_CONSUMER_SECRET;
            const url = process.env.MPESA_ENVIRONMENT === 'production' 
                ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
                : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
            
            const auth = Buffer.from(`${consumer_key}:${consumer_secret}`).toString('base64');
            const tokenResponse = await axios.get(url, {
                headers: { 'Authorization': `Basic ${auth}` }
            });
            
            const accessToken = tokenResponse.data.access_token;
            this.addResult('OAuth Token', 'PASS', 'Token generated successfully');
            
            // Test STK push endpoint
            const testPhone = '254712345678';
            const testAmount = 25;
            
            const now = new Date();
            const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
            
            const password = Buffer.from(
                `${process.env.MPESA_BUSINESS_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
            ).toString('base64');
            
            const stkUrl = process.env.MPESA_ENVIRONMENT === 'production'
                ? 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
                : 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';
            
            const stkPayload = {
                BusinessShortCode: process.env.MPESA_BUSINESS_SHORTCODE,
                Password: password,
                Timestamp: timestamp,
                TransactionType: 'CustomerPayBillOnline',
                Amount: testAmount,
                PartyA: testPhone,
                PartyB: process.env.MPESA_BUSINESS_SHORTCODE,
                PhoneNumber: testPhone,
                CallBackURL: process.env.MPESA_CALLBACK_URL,
                AccountReference: 'TEST-' + Date.now(),
                TransactionDesc: 'Test payment'
            };
            
            const stkResponse = await axios.post(stkUrl, stkPayload, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (stkResponse.data.ResponseCode === '0') {
                this.addResult('STK Push', 'PASS', 'STK push initiated successfully');
            } else {
                this.addResult('STK Push', 'FAIL', `Response: ${JSON.stringify(stkResponse.data)}`);
            }
            
        } catch (error) {
            this.addResult('STK Push', 'FAIL', error.message);
        }
    }

    async testCallbackProcessing() {
        console.log('Testing callback processing...');
        
        try {
            // Check if callback endpoint exists
            const axios = require('axios');
            
            // Test callback URL accessibility
            const callbackUrl = process.env.MPESA_CALLBACK_URL;
            if (!callbackUrl) {
                this.addResult('Callback URL', 'FAIL', 'No callback URL configured');
                return;
            }
            
            try {
                const response = await axios.post(callbackUrl, {
                    Body: {
                        stkCallback: {
                            MerchantRequestID: 'test-' + Date.now(),
                            CheckoutRequestID: 'test-' + Date.now(),
                            ResultCode: '0',
                            ResultDesc: 'Test callback',
                            CallbackMetadata: {
                                Item: [
                                    { Name: 'Amount', Value: 25 },
                                    { Name: 'PhoneNumber', Value: '254712345678' }
                                ]
                            }
                        }
                    }
                }, {
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 10000
                });
                
                this.addResult('Callback URL', 'PASS', 'Callback endpoint accessible');
                
            } catch (error) {
                if (error.code === 'ECONNREFUSED') {
                    this.addResult('Callback URL', 'FAIL', 'Connection refused - server not running');
                } else if (error.code === 'ENOTFOUND') {
                    this.addResult('Callback URL', 'FAIL', 'Domain not found - check URL');
                } else {
                    this.addResult('Callback URL', 'FAIL', `Error: ${error.message}`);
                }
            }
            
        } catch (error) {
            this.addResult('Callback Processing', 'FAIL', error.message);
        }
    }

    async testDatabaseUpdates() {
        console.log('Testing database updates...');
        
        try {
            // Check if collections exist
            const collections = await this.db.listCollections().toArray();
            const requiredCollections = ['mpesa_transactions', 'appointments', 'admissions'];
            
            let missingCollections = [];
            requiredCollections.forEach(collection => {
                if (!collections.find(c => c.name === collection)) {
                    missingCollections.push(collection);
                }
            });
            
            if (missingCollections.length === 0) {
                this.addResult('Database Collections', 'PASS', 'All required collections exist');
                
                // Test transaction creation
                const testTransaction = {
                    phone_number: '254712345678',
                    amount: 25,
                    related_id: 'test-appointment-id',
                    transaction_type: 'booking',
                    booking_type: 'normal',
                    status: 'pending',
                    created_at: new Date()
                };
                
                const result = await this.db.collection('mpesa_transactions').insertOne(testTransaction);
                this.addResult('Transaction Creation', 'PASS', 'Can create transactions');
                
                // Clean up test transaction
                await this.db.collection('mpesa_transactions').deleteOne({ _id: result.insertedId });
                
            } else {
                this.addResult('Database Collections', 'FAIL', `Missing: ${missingCollections.join(', ')}`);
            }
            
        } catch (error) {
            this.addResult('Database Updates', 'FAIL', error.message);
        }
    }

    async testPaymentStatusEndpoint() {
        console.log('Testing payment status endpoint...');
        
        try {
            const axios = require('axios');
            
            // Test the payment status endpoint
            const response = await axios.get('http://localhost:9000/api/appointments/payment-status/test-appointment-id', {
                headers: {
                    'Authorization': 'Bearer test-token',
                    'Content-Type': 'application/json'
                }
            }).catch(error => {
                if (error.response && error.response.status === 401) {
                    this.addResult('Payment Status Endpoint', 'PASS', 'Endpoint exists (auth required)');
                } else {
                    throw error;
                }
            });
            
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                this.addResult('Payment Status Endpoint', 'FAIL', 'Server not running on port 9000');
            } else {
                this.addResult('Payment Status Endpoint', 'FAIL', error.message);
            }
        }
    }

    addResult(test, status, details) {
        this.testResults.push({ test, status, details });
        console.log(`${status}: ${test} - ${details}`);
    }

    printResults() {
        console.log('\n=== TEST RESULTS SUMMARY ===\n');
        
        const passed = this.testResults.filter(r => r.status === 'PASS').length;
        const failed = this.testResults.filter(r => r.status === 'FAIL').length;
        
        console.log(`Total Tests: ${this.testResults.length}`);
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log('');
        
        if (failed > 0) {
            console.log('FAILED TESTS:');
            this.testResults.filter(r => r.status === 'FAIL').forEach(result => {
                console.log(`  - ${result.test}: ${result.details}`);
            });
            console.log('');
        }
        
        if (failed === 0) {
            console.log('All tests passed! Payment system should be working.');
        } else {
            console.log('Some tests failed. Please fix the issues above.');
        }
    }
}

// Run the test
const tester = new PaymentFlowTester();
tester.runCompleteTest().catch(console.error);
