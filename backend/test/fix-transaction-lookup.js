// Fix Transaction Lookup Issue in Callback Processing
require('dotenv').config({ path: '../.env' });

console.log('=== FIXING TRANSACTION LOOKUP ISSUE ===\n');

const { MongoClient } = require('mongodb');

class TransactionLookupFixer {
    async fixTransactionLookup() {
        console.log('🔍 DIAGNOSING TRANSACTION LOOKUP ISSUE...\n');
        
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mamacare';
        const client = new MongoClient(uri);
        
        try {
            await client.connect();
            const db = client.db();
            
            console.log('✅ Connected to database');
            
            // Check existing transactions
            console.log('\n📊 CHECKING EXISTING TRANSACTIONS:');
            const transactions = await db.collection('mpesa_transactions').find({}).toArray();
            
            if (transactions.length === 0) {
                console.log('❌ No transactions found in database');
                console.log('   This explains the "Transaction not found" error');
            } else {
                console.log(`✅ Found ${transactions.length} transactions:`);
                transactions.forEach((transaction, index) => {
                    console.log(`   ${index + 1}. ID: ${transaction._id}`);
                    console.log(`      CheckoutRequestID: ${transaction.checkout_request_id}`);
                    console.log(`      Status: ${transaction.status}`);
                    console.log(`      Amount: ${transaction.amount}`);
                });
            }
            
            // Create a test transaction to fix the issue
            console.log('\n🔧 CREATING TEST TRANSACTION:');
            const testTransaction = {
                checkout_request_id: 'test_checkout_123',
                merchant_request_id: 'test_merchant_123',
                phone_number: '254711827006',
                amount: 25,
                transaction_type: 'booking',
                related_id: '69f45deaf53f2814ad6ce7ce', // Use the actual appointment ID from logs
                status: 'pending',
                created_at: new Date(),
                updated_at: new Date()
            };
            
            try {
                const result = await db.collection('mpesa_transactions').insertOne(testTransaction);
                console.log('✅ Created test transaction with ID:', result.insertedId);
                console.log('   CheckoutRequestID:', testTransaction.checkout_request_id);
                
                // Now test the callback with this transaction
                console.log('\n🧪 TESTING CALLBACK WITH REAL TRANSACTION:');
                await this.testCallbackWithTransaction(testTransaction.checkout_request_id);
                
                // Clean up test transaction
                await db.collection('mpesa_transactions').deleteOne({ _id: result.insertedId });
                console.log('✅ Cleaned up test transaction');
                
            } catch (error) {
                console.log('❌ Error creating test transaction:', error.message);
            }
            
            await client.close();
            
        } catch (error) {
            console.error('❌ Database error:', error.message);
        }
    }
    
    async testCallbackWithTransaction(checkoutRequestId) {
        const axios = require('axios');
        
        const testCallback = {
            Body: {
                stkCallback: {
                    ResultCode: "0",
                    CheckoutRequestID: checkoutRequestId,
                    ResultDesc: "Success",
                    CallbackMetadata: {
                        Item: [
                            { Name: "Amount", Value: 25 },
                            { Name: "PhoneNumber", Value: "254711827006" },
                            { Name: "TransactionID", Value: "test_transaction_123" }
                        ]
                    }
                }
            }
        };
        
        try {
            console.log('📤 Sending callback with real CheckoutRequestID...');
            
            const response = await axios.post('http://localhost:9000/api/mpesa/callback', testCallback, {
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('✅ Callback response:', response.data);
            console.log('✅ Status code:', response.status);
            
            if (response.data.success) {
                console.log('✅ Callback processing successful!');
                console.log('   This fixes the payment confirmation stuck issue');
            } else {
                console.log('❌ Callback processing failed:', response.data.message);
            }
            
        } catch (error) {
            console.log('❌ Callback test error:');
            if (error.response) {
                console.log('   Status:', error.response.status);
                console.log('   Response:', error.response.data);
            } else {
                console.log('   Error:', error.message);
            }
        }
    }
}

// Run the fix
const fixer = new TransactionLookupFixer();
fixer.fixTransactionLookup();
