// Registration Validation Guide
console.log('=== REGISTRATION VALIDATION GUIDE ===\n');

console.log('The "Validation failed" error means one or more fields don\'t meet the requirements.\n');

console.log('=== REQUIRED FIELDS & VALIDATION RULES ===\n');

console.log('1. FULL NAME:');
console.log('   - Required: Yes');
console.log('   - Length: 2-100 characters');
console.log('   - Format: Letters and spaces only');
console.log('   - Example: "John Doe"');
console.log('   - Invalid: "John123", "John@Doe"\n');

console.log('2. ID NUMBER:');
console.log('   - Required: Yes');
console.log('   - Length: 6-20 characters');
console.log('   - Format: Numbers only');
console.log('   - Example: "12345678"');
console.log('   - Invalid: "ABC123", "12345"\n');

console.log('3. PHONE NUMBER:');
console.log('   - Required: Yes');
console.log('   - Format: 254XXXXXXXXX (exactly 12 digits)');
console.log('   - Must start with "254"');
console.log('   - Example: "254712345678"');
console.log('   - Invalid: "0712345678", "+254712345678", "25412345"\n');

console.log('4. EMAIL:');
console.log('   - Required: Yes');
console.log('   - Format: Valid email address');
console.log('   - Example: "john.doe@example.com"');
console.log('   - Invalid: "john.doe", "john@.com"\n');

console.log('5. PASSWORD:');
console.log('   - Required: Yes');
console.log('   - Length: Minimum 8 characters');
console.log('   - Requirements: At least one lowercase, one uppercase, and one number');
console.log('   - Example: "Password123"');
console.log('   - Invalid: "password", "PASSWORD", "12345678"\n');

console.log('6. ROLE:');
console.log('   - Required: Yes');
console.log('   - Options: "patient", "doctor", "admin"');
console.log('   - For patient registration: "patient"\n');

console.log('=== SAMPLE VALID REGISTRATION DATA ===\n');
console.log('{');
console.log('  "full_name": "John Testuser",');
console.log('  "id_number": "123456789",');
console.log('  "phone_number": "254712345678",');
console.log('  "email": "john.testuser@example.com",');
console.log('  "password": "Test123456",');
console.log('  "role": "patient"');
console.log('}\n');

console.log('=== COMMON VALIDATION ERRORS ===\n');
console.log('1. Phone number not in format 254XXXXXXXXX');
console.log('2. Password missing uppercase, lowercase, or number');
console.log('3. Full name containing numbers or special characters');
console.log('4. ID number too short or containing letters');
console.log('5. Invalid email format\n');

console.log('=== QUICK FIX ===\n');
console.log('Use this exact data for testing:');
console.log('Full Name: John Testuser');
console.log('ID Number: 123456789');
console.log('Phone Number: 254712345678');
console.log('Email: john.testuser' + Math.floor(Math.random() * 1000) + '@example.com');
console.log('Password: Test123456');
console.log('Role: patient\n');

console.log('=== TROUBLESHOOTING ===\n');
console.log('If you still get validation errors:');
console.log('1. Check browser console for specific error messages');
console.log('2. Ensure all fields are filled correctly');
console.log('3. Use the sample data above exactly');
console.log('4. Make sure phone number starts with "254" and has 12 digits total');
console.log('5. Ensure password has at least 8 characters with uppercase, lowercase, and number\n');

console.log('Try registering with the sample data above - it should pass validation!');
