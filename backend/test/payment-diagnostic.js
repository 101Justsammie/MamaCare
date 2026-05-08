// Payment Verification Diagnostic Tool
require('dotenv').config({ path: '../.env' });
const { getDatabase, ObjectId } = require('../config/database');

console.log('=== PAYMENT VERIFICATION DIAGNOSTIC ===\n');

async function diagnosePaymentSystem() {
    try {
        const db = getDatabase();
        if (!db) {
            console.error('Database connection failed');
            return;
        }
        
        // 1. Check recent transactions
        console.log('1. Checking recent M-Pesa transactions...');
        const recentTransactions = await db.collection('mpesa_transactions')
            .find({})
            .sort({ created_at: -1 })
            .limit(5)
            .toArray();
        
        console.log(`Found ${recentTransactions.length} recent transactions:`);
        recentTransactions.forEach((tx, index) => {
            console.log(`  ${index + 1}. ID: ${tx._id}`);
            console.log(`     Status: ${tx.status}`);
            console.log(`     Amount: ${tx.amount}`);
            console.log(`     Phone: ${tx.phone_number || tx.phone}`);
            console.log(`     Callback Received: ${tx.callback_received_at ? 'YES' : 'NO'}`);
            console.log(`     Created: ${tx.created_at}`);
            console.log('');
        });
        
        // 2. Check related appointments
        console.log('2. Checking related appointments...');
        for (const tx of recentTransactions) {
            if (tx.related_id) {
                const appointment = await db.collection('appointments').findOne({
                    _id: new ObjectId(tx.related_id)
                });
                
                if (appointment) {
                    console.log(`Appointment ${tx.related_id}:`);
                    console.log(`  Payment Status: ${appointment.payment_status}`);
                    console.log(`  Booking Confirmed: ${appointment.booking_confirmed}`);
                    console.log(`  Payment Amount: ${appointment.payment_amount}`);
                    console.log('');
                } else {
                    console.log(`No appointment found for transaction ${tx._id}`);
                }
            }
        }
        
        // 3. Check admissions
        console.log('3. Checking recent admissions...');
        const recentAdmissions = await db.collection('admissions')
            .find({})
            .sort({ created_at: -1 })
            .limit(3)
            .toArray();
        
        console.log(`Found ${recentAdmissions.length} recent admissions:`);
        recentAdmissions.forEach((admission, index) => {
            console.log(`  ${index + 1}. Patient: ${admission.patient_id}`);
            console.log(`     Ward: ${admission.ward_number}`);
            console.log(`     Bed: ${admission.bed_number}`);
            console.log(`     Created: ${admission.created_at}`);
            console.log('');
        });
        
        // 4. Check for callback processing issues
        console.log('4. Checking callback processing issues...');
        const failedCallbacks = await db.collection('mpesa_transactions')
            .find({
                $or: [
                    { callback_received_at: { $exists: false } },
                    { callback_received_at: null },
                    { status: 'pending', created_at: { $lt: new Date(Date.now() - 5 * 60 * 1000) } }
                ]
            })
            .toArray();
        
        if (failedCallbacks.length > 0) {
            console.log(`Found ${failedCallbacks.length} transactions with callback issues:`);
            failedCallbacks.forEach((tx, index) => {
                console.log(`  ${index + 1}. Transaction: ${tx._id}`);
                console.log(`     Status: ${tx.status}`);
                console.log(`     Created: ${tx.created_at}`);
                console.log(`     Issue: Callback not received or processed`);
            });
        } else {
            console.log('No callback processing issues detected');
        }
        
        // 5. Check M-Pesa configuration
        console.log('5. Checking M-Pesa configuration...');
        console.log(`Business Shortcode: ${process.env.MPESA_BUSINESS_SHORTCODE}`);
        console.log(`Consumer Key: ${process.env.MPESA_CONSUMER_KEY ? 'SET' : 'NOT SET'}`);
        console.log(`Consumer Secret: ${process.env.MPESA_CONSUMER_SECRET ? 'SET' : 'NOT SET'}`);
        console.log(`Passkey: ${process.env.MPESA_PASSKEY ? 'SET' : 'NOT SET'}`);
        console.log(`Callback URL: ${process.env.MPESA_CALLBACK_URL}`);
        console.log(`Environment: ${process.env.MPESA_ENVIRONMENT}`);
        
    } catch (error) {
        console.error('Diagnostic error:', error);
    }
}

// Run diagnostic
diagnosePaymentSystem().catch(console.error);
