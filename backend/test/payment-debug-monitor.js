// Real-time Payment Debug Monitor
require('dotenv').config({ path: '../.env' });
const { getDatabase, ObjectId } = require('../config/database');

console.log('=== REAL-TIME PAYMENT DEBUG MONITOR ===\n');

// Monitor payment flow in real-time
class PaymentMonitor {
    constructor() {
        this.db = null;
        this.monitoring = false;
        this.transactions = new Map();
    }

    async start() {
        try {
            this.db = getDatabase();
            if (!this.db) {
                console.error('Database connection failed');
                return;
            }
            
            console.log('Payment Monitor Started');
            console.log('Monitoring payment flow in real-time...\n');
            
            this.monitoring = true;
            this.startMonitoring();
            
        } catch (error) {
            console.error('Monitor start error:', error);
        }
    }

    async startMonitoring() {
        // Monitor recent transactions
        setInterval(async () => {
            if (!this.monitoring) return;
            
            try {
                await this.checkRecentTransactions();
                await this.checkRecentAppointments();
                await this.checkRecentAdmissions();
            } catch (error) {
                console.error('Monitoring error:', error);
            }
        }, 2000); // Check every 2 seconds
    }

    async checkRecentTransactions() {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
        
        const recentTransactions = await this.db.collection('mpesa_transactions')
            .find({
                created_at: { $gte: fiveMinutesAgo }
            })
            .sort({ created_at: -1 })
            .toArray();
        
        for (const transaction of recentTransactions) {
            const id = transaction._id.toString();
            if (!this.transactions.has(id)) {
                console.log(`\n=== NEW TRANSACTION DETECTED ===`);
                console.log(`ID: ${id}`);
                console.log(`Phone: ${transaction.phone_number || transaction.phone}`);
                console.log(`Amount: ${transaction.amount}`);
                console.log(`Status: ${transaction.status}`);
                console.log(`Type: ${transaction.transaction_type}`);
                console.log(`Related ID: ${transaction.related_id}`);
                console.log(`Created: ${transaction.created_at}`);
                console.log(`Callback Received: ${transaction.callback_received_at ? 'YES' : 'NO'}`);
                
                this.transactions.set(id, transaction);
            } else {
                // Check for status changes
                const existing = this.transactions.get(id);
                if (existing.status !== transaction.status) {
                    console.log(`\n=== TRANSACTION STATUS UPDATE ===`);
                    console.log(`ID: ${id}`);
                    console.log(`Status: ${existing.status} -> ${transaction.status}`);
                    console.log(`Updated: ${transaction.updated_at}`);
                    
                    this.transactions.set(id, transaction);
                }
            }
        }
    }

    async checkRecentAppointments() {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
        
        const recentAppointments = await this.db.collection('appointments')
            .find({
                updated_at: { $gte: fiveMinutesAgo }
            })
            .sort({ updated_at: -1 })
            .toArray();
        
        for (const appointment of recentAppointments) {
            console.log(`\n=== APPOINTMENT UPDATE ===`);
            console.log(`ID: ${appointment._id}`);
            console.log(`Payment Status: ${appointment.payment_status}`);
            console.log(`Booking Confirmed: ${appointment.booking_confirmed}`);
            console.log(`Updated: ${appointment.updated_at}`);
        }
    }

    async checkRecentAdmissions() {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
        
        const recentAdmissions = await this.db.collection('admissions')
            .find({
                created_at: { $gte: fiveMinutesAgo }
            })
            .sort({ created_at: -1 })
            .toArray();
        
        for (const admission of recentAdmissions) {
            console.log(`\n=== NEW ADMISSION ===`);
            console.log(`Patient: ${admission.patient_id}`);
            console.log(`Ward: ${admission.ward_number}`);
            console.log(`Bed: ${admission.bed_number}`);
            console.log(`Created: ${admission.created_at}`);
        }
    }

    async testSTKPush(phone, amount) {
        console.log(`\n=== TESTING STK PUSH ===`);
        console.log(`Phone: ${phone}`);
        console.log(`Amount: ${amount}`);
        
        try {
            const axios = require('axios');
            
            // Test OAuth token
            const consumer_key = process.env.MPESA_CONSUMER_KEY;
            const consumer_secret = process.env.MPESA_CONSUMER_SECRET;
            const url = process.env.MPESA_ENVIRONMENT === 'production' 
                ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
                : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
            
            console.log('Getting OAuth token...');
            const auth = Buffer.from(`${consumer_key}:${consumer_secret}`).toString('base64');
            const tokenResponse = await axios.get(url, {
                headers: { 'Authorization': `Basic ${auth}` }
            });
            
            const accessToken = tokenResponse.data.access_token;
            console.log('OAuth token received successfully');
            
            // Test STK push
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
                Amount: amount,
                PartyA: phone,
                PartyB: process.env.MPESA_BUSINESS_SHORTCODE,
                PhoneNumber: phone,
                CallBackURL: process.env.MPESA_CALLBACK_URL,
                AccountReference: 'TEST-' + Date.now(),
                TransactionDesc: 'Test payment'
            };
            
            console.log('Sending STK push...');
            const stkResponse = await axios.post(stkUrl, stkPayload, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('STK push response:', stkResponse.data);
            
        } catch (error) {
            console.error('STK push test failed:', error.message);
            if (error.response) {
                console.error('Response data:', error.response.data);
            }
        }
    }

    stop() {
        this.monitoring = false;
        console.log('Payment Monitor Stopped');
    }
}

// Start monitoring
const monitor = new PaymentMonitor();
monitor.start();

// Test STK push function
async function testPaymentFlow() {
    console.log('\n=== PAYMENT FLOW TEST ===');
    
    // Test with sample data
    const testPhone = '254712345678'; // Use a real phone number for testing
    const testAmount = 25;
    
    await monitor.testSTKPush(testPhone, testAmount);
}

// Instructions
console.log('Instructions:');
console.log('1. Make a payment on the website');
console.log('2. Watch this console for real-time updates');
console.log('3. To test STK push manually, run: testPaymentFlow()');
console.log('4. To stop monitoring, run: monitor.stop()');

// Export for manual testing
global.monitor = monitor;
global.testPaymentFlow = testPaymentFlow;
