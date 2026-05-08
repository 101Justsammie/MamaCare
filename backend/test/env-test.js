// Environment Variable Test
const path = require('path');
const fs = require('fs');

console.log('=== ENVIRONMENT VARIABLE TEST ===\n');

// Check if .env file exists
const envPath = path.join(__dirname, '../../.env');
console.log('Looking for .env file at:', envPath);
console.log('.env file exists:', fs.existsSync(envPath));

if (fs.existsSync(envPath)) {
    console.log('\n.env file contents (first 5 lines):');
    const envContent = fs.readFileSync(envPath, 'utf8');
    const lines = envContent.split('\n').slice(0, 5);
    lines.forEach((line, index) => {
        console.log(`${index + 1}: ${line}`);
    });
    
    // Load dotenv and test
    console.log('\nLoading dotenv...');
    require('dotenv').config({ path: envPath });
    
    console.log('\nTesting environment variables:');
    console.log('MPESA_CONSUMER_KEY:', process.env.MPESA_CONSUMER_KEY ? 'SET' : 'NOT SET');
    console.log('MPESA_CONSUMER_SECRET:', process.env.MPESA_CONSUMER_SECRET ? 'SET' : 'NOT SET');
    console.log('MPESA_BUSINESS_SHORTCODE:', process.env.MPESA_BUSINESS_SHORTCODE ? 'SET' : 'NOT SET');
    console.log('MPESA_PASSKEY:', process.env.MPESA_PASSKEY ? 'SET' : 'NOT SET');
    console.log('MPESA_ENVIRONMENT:', process.env.MPESA_ENVIRONMENT || 'NOT SET');
    console.log('MPESA_CALLBACK_URL:', process.env.MPESA_CALLBACK_URL || 'NOT SET');
    
    // Check old variable names
    console.log('\nChecking old variable names:');
    console.log('CONSUMER_KEY:', process.env.CONSUMER_KEY ? 'SET' : 'NOT SET');
    console.log('CONSUMER_SECRET:', process.env.CONSUMER_SECRET ? 'SET' : 'NOT SET');
    console.log('BUSINESS_SHORT_CODE:', process.env.BUSINESS_SHORT_CODE ? 'SET' : 'NOT SET');
    console.log('PASSKEY:', process.env.PASSKEY ? 'SET' : 'NOT SET');
    console.log('ENVIRONMENT:', process.env.ENVIRONMENT || 'NOT SET');
    console.log('CALLBACK_URL:', process.env.CALLBACK_URL || 'NOT SET');
    
} else {
    console.log('.env file not found!');
}

console.log('\n=== TEST COMPLETE ===');
