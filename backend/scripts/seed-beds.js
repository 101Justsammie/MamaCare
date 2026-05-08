// backend/scripts/seed-beds.js
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function seedBeds() {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mamacare';
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db();
        const bedsCollection = db.collection('beds');

        // Clear existing beds
        await bedsCollection.deleteMany({});
        console.log('Cleared existing beds.');

        const wards = ['A', 'B', 'C', 'D'];
        const beds = [];

        wards.forEach(ward => {
            for (let i = 1; i <= 6; i++) {
                beds.push({
                    ward_number: ward,
                    bed_number: `${ward}${i}`,
                    status: 'available',
                    patient_id: null,
                    assigned_date: null,
                    created_at: new Date()
                });
            }
        });

        const result = await bedsCollection.insertMany(beds);
        console.log(`Successfully seeded ${result.insertedCount} beds.`);
        console.log('Wards: A, B, C, D (6 beds each)');

    } catch (error) {
        console.error('Error seeding beds:', error);
    } finally {
        await client.close();
    }
}

seedBeds();
