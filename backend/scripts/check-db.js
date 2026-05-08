const { MongoClient } = require('mongodb');
require('dotenv').config();

async function checkAdmissions() {
    const client = new MongoClient(process.env.MONGODB_URI);
    try {
        await client.connect();
        const db = client.db('mamacare');
        const admissions = await db.collection('admissions').find({}).toArray();
        console.log(`Found ${admissions.length} admissions`);
        admissions.forEach(a => {
            console.log(`ID: ${a._id}, Number: ${a.admissionNumber}`);
        });
        
        // Check indexes
        const indexes = await db.collection('admissions').indexes();
        console.log('Indexes:', JSON.stringify(indexes, null, 2));
    } finally {
        await client.close();
    }
}

checkAdmissions();
