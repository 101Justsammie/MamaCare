const { MongoClient } = require('mongodb');
require('dotenv').config();

async function clean() {
    const client = new MongoClient(process.env.MONGODB_URI);
    try {
        await client.connect();
        const db = client.db('mamacare');
        
        // Remove records without admissionNumber or where it's null
        const res = await db.collection('admissions').deleteMany({
            $or: [
                { admissionNumber: { $exists: false } },
                { admissionNumber: null }
            ]
        });
        
        console.log(`Cleaned ${res.deletedCount} records`);
    } finally {
        await client.close();
    }
}

clean();
