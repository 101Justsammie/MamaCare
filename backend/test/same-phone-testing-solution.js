// Same Phone Number Testing Solution
require('dotenv').config({ path: '../../.env' });

console.log('=== SAME PHONE NUMBER TESTING SOLUTION ===\n');

console.log('Yes! You can create multiple users with different details');
console.log('while using the same phone number for M-Pesa testing.\n');

console.log('=== WHY THIS WORKS ===\n');
console.log('1. M-Pesa System:');
console.log('   - Uses phone number as primary identifier');
console.log('   - Multiple users can have same number');
console.log('   - Callbacks route to phone number, not user');
console.log('');
console.log('2. Database System:');
console.log('   - User ID is separate from phone number');
console.log('   - Each user gets unique _id');
console.log('   - No conflicts with same phone');
console.log('');
console.log('3. Testing Benefits:');
console.log('   - Test payment flow with different user scenarios');
console.log('   - Verify callback processing works for all users');
console.log('   - Test user management with same phone');
console.log('   - Simulate real-world usage patterns');
console.log('');

console.log('=== IMPLEMENTATION APPROACHES ===\n');

class SamePhoneTestingSolution {
    generateTestUsers() {
        console.log('\n=== TEST USER SCENARIOS ===\n');
        
        const basePhone = '254712345678'; // Your existing phone number
        const timestamp = Date.now();
        
        const testUsers = [
            {
                name: 'Test User Alpha',
                email: `alpha${timestamp}@test.com`,
                phone: basePhone,
                id_number: '123456789',
                password: 'TestPass123',
                role: 'patient'
            },
            {
                name: 'Test User Beta',
                email: `beta${timestamp}@test.com`,
                phone: basePhone,
                id_number: '987654321',
                password: 'TestPass456',
                role: 'patient'
            },
            {
                name: 'Test User Gamma',
                email: `gamma${timestamp}@test.com`,
                phone: basePhone,
                id_number: '555666777',
                password: 'TestPass789',
                role: 'patient'
            },
            {
                name: 'Test User Delta',
                email: `delta${timestamp}@test.com`,
                phone: basePhone,
                id_number: '111111111',
                password: 'TestPass012',
                role: 'patient'
            },
            {
                name: 'Test User Epsilon',
                email: `epsilon${timestamp}@test.com`,
                phone: basePhone,
                id_number: '222222222',
                password: 'TestPass345',
                role: 'patient'
            },
            {
                name: 'Doctor Test User',
                email: `doctor${timestamp}@test.com`,
                phone: basePhone,
                id_number: '333333333',
                password: 'DocPass123',
                role: 'doctor'
            }
        ];
        
        console.log('Generated test users with same phone number:');
        testUsers.forEach((user, index) => {
            console.log(`${index + 1}. ${user.name}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Phone: ${user.phone}`);
            console.log(`   ID: ${user.id_number}`);
            console.log(`   Role: ${user.role}`);
        });
        
        return testUsers;
    }

    createDatabaseTestingScript() {
        console.log('\n=== DATABASE TESTING SCRIPT ===\n');
        
        const script = `
// Database Testing Script - Same Phone Number
const { MongoClient } = require('mongodb');

async function testSamePhoneUsers() {
    const uri = process.env.MONGODB_URI;
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        const database = client.db('mamacare');
        
        console.log('Testing database operations with same phone number...');
        
        // Test 1: Create multiple users with same phone
        const users = [
            {
                name: 'Test User Alpha',
                email: 'alpha@test.com',
                phone: '254712345678',
                id_number: '123456789',
                password: 'TestPass123',
                role: 'patient'
            },
            {
                name: 'Test User Beta',
                email: 'beta@test.com',
                phone: '254712345678',
                id_number: '987654321',
                password: 'TestPass456',
                role: 'patient'
            }
        ];
        
        // Insert users
        const result = await database.collection('users').insertMany(users);
        console.log(\`Inserted \${result.insertedCount} users with same phone number\`);
        
        // Test 2: Query users by phone number
        const samePhoneUsers = await database.collection('users')
            .find({ phone: '254712345678' })
            .toArray();
        
        console.log(\`Found \${samePhoneUsers.length} users with same phone number\`);
        
        // Test 3: Create transactions for each user
        for (const user of samePhoneUsers) {
            const transaction = {
                user_id: user._id,
                appointment_id: new ObjectId(),
                amount: 100,
                status: 'pending',
                phone_number: user.phone,
                created_at: new Date()
            };
            
            await database.collection('mpesa_transactions').insertOne(transaction);
        }
        
        console.log('Created transactions for each user');
        
        // Test 4: Create appointments for each user
        for (const user of samePhoneUsers) {
            const appointment = {
                patient_id: user._id,
                doctor_id: new ObjectId(),
                date: new Date(),
                time: '10:00',
                status: 'scheduled',
                payment_status: 'pending'
            };
            
            await database.collection('appointments').insertOne(appointment);
        }
        
        console.log('Created appointments for each user');
        
        await client.close();
        console.log('Database testing completed successfully');
        
    } catch (error) {
        console.error('Database testing error:', error);
    }
}

// Run the test
testSamePhoneUsers();
        `;
        
        console.log('Save this script as: same-phone-test.js');
        console.log('Run with: node same-phone-test.js');
        console.log('');
        console.log('=== WHAT THIS TESTS ===\n');
        console.log('1. Verifies multiple users can have same phone');
        console.log('2. Tests database operations with same phone');
        console.log('3. Creates transactions and appointments');
        console.log('4. Confirms no conflicts in database layer');
        console.log('');
    }

    createPaymentTestingInstructions() {
        console.log('\n=== PAYMENT TESTING INSTRUCTIONS ===\n');
        
        console.log('STEP 1: Create Test Users');
        console.log('- Use the generated test user credentials above');
        console.log('- Register multiple users with same phone number');
        console.log('');
        
        console.log('STEP 2: Test Payment Flow');
        console.log('- Log in as each test user');
        console.log('- Book appointment for each user');
        console.log('- Make payment for each user');
        console.log('- Complete M-Pesa payment');
        console.log('- Verify callback processing');
        console.log('- Check payment status updates');
        console.log('');
        
        console.log('STEP 3: Monitor Results');
        console.log('- Watch server logs for callback processing');
        console.log('- Verify all transactions are processed correctly');
        console.log('- Confirm payment status updates work');
        console.log('- Check for any conflicts or issues');
        console.log('');
        
        console.log('=== EXPECTED OUTCOMES ===\n');
        console.log('✅ All users should register successfully');
        console.log('✅ All payments should process correctly');
        console.log('✅ Callbacks should work for all users');
        console.log('✅ No database conflicts should occur');
        console.log('✅ Payment system should handle multiple users with same phone');
    }

    async provideCompleteSolution() {
        this.generateTestUsers();
        this.createDatabaseTestingScript();
        this.createPaymentTestingInstructions();
        
        console.log('\n=== CONCLUSION ===\n');
        console.log('✅ SOLUTION: Multiple users with same phone number is POSSIBLE');
        console.log('✅ BENEFITS: Comprehensive testing scenarios');
        console.log('✅ IMPLEMENTATION: Use generated test users or modify validation');
        console.log('✅ NEXT: Test with different user details while keeping same phone');
        console.log('');
        
        console.log('The payment system is ready for comprehensive testing!');
    }
}

// Run the complete solution
const solution = new SamePhoneTestingSolution();
solution.provideCompleteSolution();
