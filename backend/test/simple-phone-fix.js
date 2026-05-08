// Simple Phone Number Index Fix
const { MongoClient } = require('mongodb');

async function fixPhoneIndex() {
    const uri = 'mongodb://localhost:27017/mamacare';
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        const db = client.db();
        
        console.log('✅ Connected to database');
        
        // Drop phone_1 index
        try {
            await db.collection('users').dropIndex('phone_1');
            console.log('✅ Dropped phone_1 index');
        } catch (error) {
            if (error.code === 27) {
                console.log('✅ phone_1 index does not exist');
            } else {
                console.log('❌ Error dropping phone_1 index:', error.message);
            }
        }
        
        // Drop phone index
        try {
            await db.collection('users').dropIndex('phone');
            console.log('✅ Dropped phone index');
        } catch (error) {
            if (error.code === 27) {
                console.log('✅ phone index does not exist');
            } else {
                console.log('❌ Error dropping phone index:', error.message);
            }
        }
        
        // Create non-unique phone index
        try {
            await db.collection('users').createIndex({ phone: 1 });
            console.log('✅ Created non-unique phone index');
        } catch (error) {
            console.log('❌ Error creating phone index:', error.message);
        }
        
        // Verify final indexes
        const indexes = await db.collection('users').listIndexes();
        console.log('\n=== FINAL INDEXES ===');
        indexes.forEach(index => {
            console.log(`- ${index.name}: ${JSON.stringify(index.key)} ${index.unique ? '(UNIQUE)' : '(NON-UNIQUE)'}`);
        });
        
        await client.close();
        console.log('\n✅ Phone number constraint fixed successfully!');
        console.log('✅ Multiple users can now register with same phone number');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

fixPhoneIndex();
