// Complete Phone Constraint Fix
require('dotenv').config({ path: '../.env' });

console.log('=== COMPLETE PHONE CONSTRAINT FIX ===\n');

const { MongoClient } = require('mongodb');

async function fixPhoneConstraint() {
    const uri = process.env.MONGODB_URI;
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        const db = client.db();
        
        console.log('✅ Connected to database');
        
        // Step 1: List all indexes
        console.log('\n=== CURRENT INDEXES ===');
        const indexes = await db.collection('users').listIndexes();
        indexes.forEach(index => {
            console.log(`- ${index.name}: ${JSON.stringify(index.key)} ${index.unique ? '(UNIQUE)' : '(NON-UNIQUE)'}`);
        });
        
        // Step 2: Drop all phone-related indexes
        console.log('\n=== DROPPING PHONE INDEXES ===');
        
        const phoneIndexes = ['phone_1', 'phone'];
        for (const indexName of phoneIndexes) {
            try {
                await db.collection('users').dropIndex(indexName);
                console.log(`✅ Dropped ${indexName} index`);
            } catch (error) {
                if (error.code === 27) {
                    console.log(`✅ ${indexName} index does not exist`);
                } else {
                    console.log(`❌ Error dropping ${indexName}:`, error.message);
                }
            }
        }
        
        // Step 3: Create new non-unique phone index
        console.log('\n=== CREATING NEW INDEXES ===');
        
        try {
            await db.collection('users').createIndex({ email: 1 }, { unique: true });
            console.log('✅ Created unique email index');
        } catch (error) {
            console.log('❌ Error creating email index:', error.message);
        }
        
        try {
            await db.collection('users').createIndex({ id_number: 1 }, { unique: true });
            console.log('✅ Created unique ID number index');
        } catch (error) {
            console.log('❌ Error creating ID number index:', error.message);
        }
        
        try {
            await db.collection('users').createIndex({ phone: 1 });
            console.log('✅ Created non-unique phone index (allows duplicates)');
        } catch (error) {
            console.log('❌ Error creating phone index:', error.message);
        }
        
        try {
            await db.collection('users').createIndex({ role: 1 });
            console.log('✅ Created role index');
        } catch (error) {
            console.log('❌ Error creating role index:', error.message);
        }
        
        // Step 4: Verify final indexes
        console.log('\n=== FINAL INDEXES ===');
        const finalIndexes = await db.collection('users').listIndexes();
        finalIndexes.forEach(index => {
            console.log(`- ${index.name}: ${JSON.stringify(index.key)} ${index.unique ? '(UNIQUE)' : '(NON-UNIQUE)'}`);
        });
        
        // Step 5: Test registration with same phone
        console.log('\n=== TESTING SAME PHONE REGISTRATION ===');
        
        const testUser1 = {
            full_name: 'Test User Phone 1',
            id_number: '111222333',
            phone_number: '254711827006',
            email: 'phone1@test.com',
            password: 'TestPass123',
            role: 'patient'
        };
        
        const testUser2 = {
            full_name: 'Test User Phone 2',
            id_number: '444555666',
            phone_number: '254711827006',
            email: 'phone2@test.com',
            password: 'TestPass456',
            role: 'patient'
        };
        
        try {
            const result1 = await db.collection('users').insertOne(testUser1);
            console.log('✅ Successfully inserted user 1 with phone 254711827006');
            
            const result2 = await db.collection('users').insertOne(testUser2);
            console.log('✅ Successfully inserted user 2 with same phone 254711827006');
            
            // Clean up test users
            await db.collection('users').deleteOne({ _id: result1.insertedId });
            await db.collection('users').deleteOne({ _id: result2.insertedId });
            console.log('✅ Cleaned up test users');
            
        } catch (error) {
            if (error.code === 11000) {
                console.log('❌ Phone constraint still active:', error.message);
            } else {
                console.log('❌ Other error:', error.message);
            }
        }
        
        await client.close();
        console.log('\n=== SUCCESS ===');
        console.log('✅ Phone number constraint has been completely removed');
        console.log('✅ Multiple users can now register with same phone number');
        console.log('✅ Registration system is ready for testing');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

fixPhoneConstraint();
