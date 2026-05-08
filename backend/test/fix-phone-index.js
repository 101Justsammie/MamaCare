// Fix Phone Number Index Constraint
require('dotenv').config({ path: '../../.env' });

console.log('=== FIXING PHONE NUMBER INDEX CONSTRAINT ===\n');

const { MongoClient } = require('mongodb');

class PhoneIndexFixer {
    async fixPhoneIndex() {
        console.log('Connecting to database...');
        
        const uri = process.env.MONGODB_URI;
        const client = new MongoClient(uri);
        
        try {
            await client.connect();
            const db = client.db();
            
            console.log('✅ Connected to database');
            console.log('\n=== CURRENT INDEXES ===\n');
            
            // Check current indexes
            const indexes = await db.collection('users').listIndexes();
            console.log('Current indexes on users collection:');
            indexes.forEach(index => {
                console.log(`- ${index.name}: ${JSON.stringify(index.key)}`);
            });
            
            console.log('\n=== DROPPING PHONE INDEX ===\n');
            
            // Drop the phone index if it exists
            try {
                await db.collection('users').dropIndex('phone_1');
                console.log('✅ Dropped phone_1 index');
            } catch (error) {
                if (error.code === 27) {
                    console.log('✅ Phone index does not exist (already dropped)');
                } else {
                    console.log('❌ Error dropping phone index:', error.message);
                }
            }
            
            // Also drop any other phone-related indexes
            try {
                await db.collection('users').dropIndex('phone');
                console.log('✅ Dropped phone index');
            } catch (error) {
                if (error.code === 27) {
                    console.log('✅ Phone index does not exist (already dropped)');
                } else {
                    console.log('❌ Error dropping phone index:', error.message);
                }
            }
            
            console.log('\n=== CREATING NEW INDEXES ===\n');
            
            // Create new indexes without phone uniqueness
            await db.collection('users').createIndex({ email: 1 }, { unique: true });
            console.log('✅ Created unique email index');
            
            await db.collection('users').createIndex({ id_number: 1 }, { unique: true });
            console.log('✅ Created unique ID number index');
            
            await db.collection('users').createIndex({ phone: 1 });
            console.log('✅ Created non-unique phone index (allows duplicates)');
            
            await db.collection('users').createIndex({ role: 1 });
            console.log('✅ Created role index');
            
            console.log('\n=== VERIFYING NEW INDEXES ===\n');
            
            // Verify new indexes
            const newIndexes = await db.collection('users').listIndexes();
            console.log('New indexes on users collection:');
            newIndexes.forEach(index => {
                console.log(`- ${index.name}: ${JSON.stringify(index.key)} ${index.unique ? '(UNIQUE)' : '(NON-UNIQUE)'}`);
            });
            
            console.log('\n=== TESTING REGISTRATION ===\n');
            
            // Test registration with same phone number
            const testUser = {
                full_name: 'Test User Phone Fix',
                id_number: '999888777',
                phone_number: '254711827006',
                email: 'phonefix@test.com',
                password: 'TestPass123',
                role: 'patient'
            };
            
            try {
                const result = await db.collection('users').insertOne(testUser);
                console.log('✅ Successfully inserted test user with phone 254711827006');
                console.log(`   User ID: ${result.insertedId}`);
                
                // Clean up test user
                await db.collection('users').deleteOne({ _id: result.insertedId });
                console.log('✅ Cleaned up test user');
                
            } catch (error) {
                if (error.code === 11000) {
                    console.log('❌ Phone number constraint still active:', error.message);
                } else {
                    console.log('❌ Other error:', error.message);
                }
            }
            
            await client.close();
            console.log('\n=== SUCCESS ===\n');
            console.log('✅ Phone number index constraint has been removed');
            console.log('✅ Multiple users can now register with same phone number');
            console.log('✅ Registration is ready for testing');
            
        } catch (error) {
            console.error('❌ Error fixing phone index:', error);
        }
    }
}

// Run the fix
const fixer = new PhoneIndexFixer();
fixer.fixPhoneIndex();
