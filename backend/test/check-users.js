// Check existing users in database
require('dotenv').config({ path: '../.env' });
const { getDatabase } = require('../config/database');

async function checkUsers() {
    try {
        const db = getDatabase();
        if (!db) {
            console.log('Database not available');
            return;
        }
        
        console.log('Checking existing users...\n');
        
        const users = await db.collection('users').find({}).toArray();
        
        if (users.length === 0) {
            console.log('No users found in database');
            return;
        }
        
        console.log(`Found ${users.length} users:\n`);
        
        users.forEach((user, index) => {
            console.log(`${index + 1}. Email: ${user.email}`);
            console.log(`   Role: ${user.role}`);
            console.log(`   Phone: ${user.phone}`);
            console.log(`   User ID: ${user.user_id}`);
            console.log(`   Active: ${user.is_active || 'Not specified'}`);
            console.log('');
        });
        
        // Check for admin users
        const adminUsers = users.filter(u => u.role === 'admin');
        if (adminUsers.length === 0) {
            console.log('No admin users found. Creating admin user...');
            
            const adminUser = {
                full_name: 'System Administrator',
                email: 'admin@mamacare.com',
                phone: '254700000001',
                role: 'admin',
                password: 'admin123', // This will be hashed
                is_active: true,
                created_at: new Date(),
                updated_at: new Date()
            };
            
            // Simple hash for testing (in production, use bcrypt)
            adminUser.password = 'admin123'; // Plain text for testing
            
            const result = await db.collection('users').insertOne(adminUser);
            console.log('Admin user created with ID:', result.insertedId);
        } else {
            console.log(`Found ${adminUsers.length} admin user(s):`);
            adminUsers.forEach(admin => {
                console.log(`- ${admin.email} (${admin.phone})`);
            });
        }
        
    } catch (error) {
        console.error('Error checking users:', error);
    }
}

checkUsers();
