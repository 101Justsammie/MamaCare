// backend/scripts/create-test-users.js
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createTestUsers() {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/mamacare';
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db();
        const usersCollection = db.collection('users');

        // Clear existing test users if they exist
        await usersCollection.deleteMany({ email: { $in: ['admin@test.com', 'doctor@test.com', 'patient@test.com'] } });
        console.log('Cleared existing test users.');

        const passwordHash = await bcrypt.hash('password123', 10);

        const testUsers = [
            {
                full_name: 'Test Admin',
                id_number: 'ADMIN001',
                phone: '254700000001',
                email: 'admin@test.com',
                password_hash: passwordHash,
                role: 'admin',
                created_at: new Date()
            },
            {
                full_name: 'Test Doctor',
                id_number: 'DOCTOR001',
                phone: '254700000002',
                email: 'doctor@test.com',
                password_hash: passwordHash,
                role: 'doctor',
                created_at: new Date()
            },
            {
                full_name: 'Test Patient',
                id_number: 'PATIENT001',
                phone: '254712345678', // Use a realistic phone for M-Pesa tests
                email: 'patient@test.com',
                password_hash: passwordHash,
                role: 'patient',
                created_at: new Date()
            }
        ];

        const result = await usersCollection.insertMany(testUsers);
        console.log(`Successfully created ${result.insertedCount} test users.`);
        console.log('Credentials:');
        console.log('- Admin: admin@test.com / password123');
        console.log('- Doctor: doctor@test.com / password123');
        console.log('- Patient: patient@test.com / password123');

    } catch (error) {
        console.error('Error creating test users:', error);
    } finally {
        await client.close();
    }
}

createTestUsers();
