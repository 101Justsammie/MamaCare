// Test Callback Endpoint
const axios = require('axios');

async function testCallback() {
    console.log('=== TESTING CALLBACK ENDPOINT ===\n');
    
    const testCallback = {
        Body: {
            stkCallback: {
                ResultCode: "0",
                CheckoutRequestID: "test_checkout_123",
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
        console.log('🔍 Testing callback endpoint...');
        console.log('📤 Sending test callback data...');
        
        const response = await axios.post('http://localhost:9000/api/mpesa/callback', testCallback, {
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('✅ Callback endpoint response:', response.data);
        console.log('✅ Status code:', response.status);
        
        if (response.data.success) {
            console.log('✅ Callback processing successful!');
        } else {
            console.log('❌ Callback processing failed:', response.data.message);
        }
        
    } catch (error) {
        console.log('❌ Callback endpoint error:');
        if (error.response) {
            console.log('   Status:', error.response.status);
            console.log('   Response:', error.response.data);
        } else {
            console.log('   Error:', error.message);
        }
    }
    
    console.log('\n🎯 CALLBACK TEST COMPLETE');
    console.log('If this test fails, the callback endpoint has issues.');
    console.log('This explains why payments get stuck at confirmation.');
}

testCallback();
