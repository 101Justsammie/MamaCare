// Fixed Database Initialization - No Phone Number Uniqueness
const { MongoClient } = require('mongodb');

async function initializeDatabase() {
    const uri = process.env.MONGODB_URI;
    const client = new MongoClient(uri);
    
    try {
        await client.connect();
        const db = client.db();
        
        console.log('📑 Creating database indexes for performance...');
        
        // Create indexes without phone number uniqueness
        await db.collection('users').createIndex({ email: 1 }, { unique: true });
        console.log('✅ Created unique email index');
        
        // Phone number index without uniqueness constraint
        await db.collection('users').createIndex({ phone: 1 });
        console.log('✅ Created non-unique phone index (allows duplicates)');
        
        await db.collection('users').createIndex({ id_number: 1 }, { unique: true });
        console.log('✅ Created unique ID number index');
        
        await db.collection('users').createIndex({ role: 1 });
        console.log('✅ Created role index');
        
        // Create other collection indexes
        await db.collection('appointments').createIndex({ patient_id: 1 });
        await db.collection('appointments').createIndex({ appointment_date: 1 });
        await db.collection('appointments').createIndex({ payment_status: 1 });
        
        await db.collection('admissions').createIndex({ patient_id: 1 });
        await db.collection('admissions').createIndex({ ward_id: 1 });
        await db.collection('admissions').createIndex({ is_discharged: 1 });
        
        await db.collection('mpesa_transactions').createIndex({ user_id: 1 });
        await db.collection('mpesa_transactions').createIndex({ merchant_request_id: 1 });
        await db.collection('mpesa_transactions').createIndex({ checkout_request_id: 1 });
        await db.collection('mpesa_transactions').createIndex({ created_at: 1 });
        
        console.log('✅ Database indexes created successfully');
        console.log('✅ Phone number uniqueness constraint removed');
        
        await client.close();
        
    } catch (error) {
        console.error('❌ Database initialization error:', error);
        throw error;
    }
}

module.exports = { initializeDatabase };
