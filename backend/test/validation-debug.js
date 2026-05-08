// Validation Debug - Detailed Troubleshooting
require('dotenv').config({ path: '../../.env' });

console.log('=== VALIDATION DEBUG - DETAILED TROUBLESHOOTING ===\n');

console.log('Since you\'re still getting validation errors, let me help you debug this step by step.\n');

console.log('=== STEP 1: CHECK BROWSER CONSOLE ===\n');
console.log('1. Open browser developer tools (F12)');
console.log('2. Go to "Console" tab');
console.log('3. Try registering again');
console.log('4. Look for specific error messages in the console');
console.log('5. The error will show exactly which field is failing\n');

console.log('=== STEP 2: CHECK NETWORK TAB ===\n');
console.log('1. Go to "Network" tab in developer tools');
console.log('2. Try registering again');
console.log('3. Look for the POST /api/auth/register request');
console.log('4. Click on it and check the "Response" tab');
console.log('5. This will show the exact validation error message\n');

console.log('=== STEP 3: COMMON VALIDATION ISSUES ===\n');
console.log('Based on the validation rules, here are the most likely issues:\n');

console.log('A. PHONE NUMBER:');
console.log('   - Must be exactly: 254XXXXXXXXX');
console.log('   - Total digits: 12 (including 254)');
console.log('   - Example: 254712345678');
console.log('   - Common mistakes:');
console.log('     * Using 0712345678 (missing 254)');
console.log('     * Using +254712345678 (has + sign)');
console.log('     * Using 2541234567890 (too many digits)\n');

console.log('B. PASSWORD:');
console.log('   - Must have: Uppercase + Lowercase + Number');
console.log('   - Minimum: 8 characters');
console.log('   - Examples: Test123456, Password123, MyPass123');
console.log('   - Common mistakes:');
console.log('     * password (no uppercase)');
console.log('     * PASSWORD (no lowercase)');
console.log('     * Test123 (too short)');
console.log('     * Testpassword (no number)\n');

console.log('C. FULL NAME:');
console.log('   - Only letters and spaces allowed');
console.log('   - Examples: John Doe, Mary Smith');
console.log('   - Common mistakes:');
console.log('     * John123 (contains numbers)');
console.log('     * John@Doe (contains special character)');
console.log('     * J (too short)\n');

console.log('D. EMAIL:');
console.log('   - Must be valid email format');
console.log('   - Examples: john@example.com, mary.smith@test.com');
console.log('   - Common mistakes:');
console.log('     * john (missing @ and domain)');
console.log('     * john@ (missing domain)');
console.log('     * john@.com (invalid domain)\n');

console.log('=== STEP 4: TEST WITH EXACT VALUES ===\n');
console.log('Try these EXACT values one by one:\n');

const testData = [
    {
        full_name: 'John Testuser',
        id_number: '123456789',
        phone_number: '254712345678',
        email: 'john.testuser' + Math.floor(Math.random() * 10000) + '@example.com',
        password: 'Test123456',
        role: 'patient'
    }
];

console.log('Copy and paste these exact values:');
console.log('Full Name: ' + testData[0].full_name);
console.log('ID Number: ' + testData[0].id_number);
console.log('Phone Number: ' + testData[0].phone_number);
console.log('Email: ' + testData[0].email);
console.log('Password: ' + testData[0].password);
console.log('Role: ' + testData[0].role);

console.log('\n=== STEP 5: ALTERNATIVE APPROACH ===\n');
console.log('If validation still fails, try this alternative:');
console.log('1. Use an existing patient account to test payment');
console.log('2. Or create a simple test user manually in the database');
console.log('3. The main goal is to test the payment system\n');

console.log('=== STEP 6: BYPASS VALIDATION FOR TESTING ===\n');
console.log('If you want to bypass validation temporarily:');
console.log('1. I can help you create a test user directly in the database');
console.log('2. Or modify validation rules to be more lenient');
console.log('3. This is just for testing the payment system\n');

console.log('\n=== IMMEDIATE ACTION ===\n');
console.log('1. Try the exact test data above');
console.log('2. Check browser console for specific errors');
console.log('3. If still failing, tell me the exact error message');
console.log('4. I\'ll help you fix the specific validation issue');

console.log('\nThe payment system is ready - we just need to get past this registration hurdle!');
