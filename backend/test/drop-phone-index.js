// Direct Phone Index Drop Script
require('dotenv').config({ path: '../.env' });

console.log('=== DROPPING PHONE INDEX CONSTRAINT ===\n');

const { MongoClient } = require('mongodb');

async function dropPhoneIndex() {
    const uri = process.env.MONGODB_URI;
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        const db = client.db();
        
        console.log('✅ Connected to database');
        
        // Drop the phone_1 index
        try {
            await db.collection('users').dropIndex('phone_1');
            console.log('✅ Dropped phone_1 index successfully');
        } catch (error) {
            if (error.code === 27) {
                console.log('✅ phone_1 index does not exist');
            } else {
                console.log('❌ Error dropping phone_1 index:', error.message);
            }
        }
        
        // Create non-unique phone index
        try {
            await db.collection('users').createIndex({ phone: 1 }, { unique: false });
            console.log('✅ Created non-unique phone index');
        } catch (error) {
            console.log('❌ Error creating non-unique phone index:', error.message);
        }
        
        // Verify indexes
        const indexes = await db.collection('users').listIndexes();
        console.log('\n=== CURRENT INDEXES ===');
        indexes.forEach(index => {
            console.log(`- ${index.name}: ${JSON.stringify(index.key)} ${index.unique ? '(UNIQUE)' : '(NON-UNIQUE)'}`);
        });
        
        await client.close();
        console.log('\n✅ Phone index constraint removed successfully!');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

dropPhoneIndex();
