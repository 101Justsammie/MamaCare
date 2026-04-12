#!/usr/bin/env node

// M-Pesa Configuration Validation Script
require('dotenv').config();

console.log('🔐 M-PESA CONFIGURATION VALIDATION REPORT');
console.log('═══════════════════════════════════════════════════════════════');

// 1. Check required environment variables
const requiredVars = [
  'CONSUMER_KEY',
  'CONSUMER_SECRET', 
  'PASSKEY',
  'BUSINESS_SHORT_CODE',
  'MPESA_CALLBACK_URL',
  'MPESA_ENV'
];

console.log('\n📋 1. ENVIRONMENT VARIABLES CHECK:');
let allVarsPresent = true;

requiredVars.forEach(varName => {
  const value = process.env[varName];
  const status = value ? '✅ LOADED' : '❌ MISSING';
  console.log(`   ${varName}: ${status}`);
  if (!value) allVarsPresent = false;
});

// 2. Check variable formats
console.log('\n📝 2. VARIABLE FORMAT CHECK:');

// Check CONSUMER_KEY format
const consumerKey = process.env.CONSUMER_KEY;
if (consumerKey) {
  const keyValid = /^[a-zA-Z0-9_-]+$/.test(consumerKey);
  console.log(`   CONSUMER_KEY format: ${keyValid ? '✅ VALID' : '❌ INVALID'}`);
}

// Check BUSINESS_SHORT_CODE format
const shortcode = process.env.BUSINESS_SHORT_CODE;
if (shortcode) {
  const codeValid = /^\d+$/.test(shortcode);
  console.log(`   BUSINESS_SHORT_CODE format: ${codeValid ? '✅ VALID' : '❌ INVALID'}`);
}

// Check callback URL format
const callbackUrl = process.env.MPESA_CALLBACK_URL;
if (callbackUrl) {
  const urlValid = /^https?:\/\/.+/.test(callbackUrl);
  const isHttps = callbackUrl.startsWith('https://');
  console.log(`   Callback URL format: ${urlValid ? '✅ VALID' : '❌ INVALID'}`);
  console.log(`   Callback URL HTTPS: ${isHttps ? '✅ SECURE' : '⚠️  INSECURE (HTTP)'}`);
}

// 3. Check environment
console.log('\n🌍 3. ENVIRONMENT CHECK:');
const env = process.env.MPESA_ENV;
if (env) {
  const validEnv = ['sandbox', 'production'].includes(env);
  console.log(`   MPESA_ENV: ${env} ${validEnv ? '✅ VALID' : '❌ INVALID'}`);
}

// 4. Test token generation
console.log('\n🔑 4. TOKEN GENERATION TEST:');
try {
  const MpesaService = require('../utils/mpesaService');
  const service = new MpesaService();
  
  console.log('   Service instantiation: ✅ SUCCESS');
  console.log(`   Consumer Key: ${service.consumerKey ? '✅ LOADED' : '❌ MISSING'}`);
  console.log(`   Consumer Secret: ${service.consumerSecret ? '✅ LOADED' : '❌ MISSING'}`);
  console.log(`   Passkey: ${service.passkey ? '✅ LOADED' : '❌ MISSING'}`);
  console.log(`   Shortcode: ${service.shortcode ? '✅ LOADED' : '❌ MISSING'}`);
  
  // Test token generation
  service.getAccessToken()
    .then(token => {
      console.log(`   Token generation: ✅ SUCCESS`);
      console.log(`   Token length: ${token ? token.length : 0}`);
    })
    .catch(error => {
      console.log(`   Token generation: ❌ FAILED`);
      console.log(`   Error: ${error.message}`);
    });
} catch (error) {
  console.log(`   Service test: ❌ FAILED`);
  console.log(`   Error: ${error.message}`);
}

// 5. Summary
console.log('\n📊 5. VALIDATION SUMMARY:');
console.log(`   All variables present: ${allVarsPresent ? '✅ YES' : '❌ NO'}`);
console.log(`   Configuration ready: ${allVarsPresent ? '✅ READY' : '❌ NOT READY'}`);

console.log('\n═══════════════════════════════════════════════════════════════');
