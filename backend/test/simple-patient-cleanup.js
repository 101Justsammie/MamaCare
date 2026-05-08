// Simple Patient Cleanup - Manual Approach
console.log('=== SIMPLE PATIENT CLEANUP ===\n');

console.log('Since the database connection is having issues, let me provide you with');
console.log('a manual approach to clean up patient users and start fresh.\n');

console.log('=== METHOD 1: DATABASE CLEANUP ===\n');
console.log('1. Go to MongoDB Atlas dashboard');
console.log('2. Navigate to your database');
console.log('3. Go to the "users" collection');
console.log('4. Filter by: { "role": "patient" }');
console.log('5. Delete all documents matching this filter');
console.log('');
console.log('Also delete these collections:');
console.log('- "appointments" collection (all documents)');
console.log('- "admissions" collection (all documents)');
console.log('- "mpesa_transactions" collection (all documents)');

console.log('\n=== METHOD 2: CLEAN START ===\n');
console.log('If you prefer not to delete existing data, you can:');
console.log('1. Create a new patient with completely different details');
console.log('2. Use a different phone number (not used before)');
console.log('3. Use a different email address');
console.log('4. This avoids any potential collisions with existing data');

console.log('\n=== METHOD 3: FRESH DATABASE ===\n');
console.log('For a completely fresh start:');
console.log('1. Create a new database in MongoDB Atlas');
console.log('2. Update the MONGODB_URI in your .env file');
console.log('3. Restart the server');
console.log('4. This gives you a completely clean slate');

console.log('\n=== RECOMMENDED APPROACH ===\n');
console.log('For testing the payment system, I recommend:');
console.log('1. Create a new patient user with unique details');
console.log('2. Use phone number: 2547' + Math.floor(Math.random() * 900000000 + 100000000));
console.log('3. Use email: testuser' + Math.floor(Math.random() * 10000) + '@test.com');
console.log('4. This avoids any potential collisions without deleting data');

console.log('\n=== NEXT STEPS ===\n');
console.log('1. Choose one of the cleanup methods above');
console.log('2. Create a fresh patient user');
console.log('3. Test the complete payment flow');
console.log('4. Monitor for any issues with the new user');

console.log('\n=== WHY THIS HELPS ===\n');
console.log('Starting fresh eliminates:');
console.log('- Potential database record conflicts');
console.log('- Transaction ID collisions');
console.log('- Appointment booking conflicts');
console.log('- Payment status polling conflicts');
console.log('');
console.log('This will help us determine if the issue is:');
console.log('- User-specific data corruption');
console.log('- System-wide payment processing issue');
console.log('- Database relationship problems');

console.log('\n=== IMMEDIATE ACTION ===\n');
console.log('Try creating a new patient user now with:');
console.log('- Name: Test Patient');
console.log('- Email: test' + Math.floor(Math.random() * 1000) + '@patient.com');
console.log('- Phone: 2547' + Math.floor(Math.random() * 900000000 + 100000000));
console.log('- Password: Test123456!');
console.log('');
console.log('Then test the complete payment flow with this new user.');
