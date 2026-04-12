#!/usr/bin/env node

// Test M-Pesa Service Functionality
require('dotenv').config();

console.log('🔍 M-PESA SERVICE ISOLATION TEST');
console.log('═══════════════════════════════════════════════════════');

// Test 1: Direct module import
console.log('\n📦 1. Testing direct module import...');
try {
  const mpesaService = require('./utils/mpesaService');
  console.log('   ✅ Module imported successfully');
  console.log('   📋 Module type:', typeof mpesaService);
  console.log('   🔍 validatePhoneNumber type:', typeof mpesaService.validatePhoneNumber);
  
  // Test function call
  if (mpesaService.validatePhoneNumber) {
    const testPhone = '0712345678';
    const result = mpesaService.validatePhoneNumber(testPhone);
    console.log('   ✅ Function call successful:', testPhone, '->', result);
  } else {
    console.log('   ❌ Function not accessible');
  }
} catch (error) {
  console.log('   ❌ Module import failed:', error.message);
}

// Test 2: Simulate server import
console.log('\n🌐 2. Testing server-style import...');
try {
  // Clear require cache to simulate fresh server start
  delete require.cache[require.resolve('./utils/mpesaService')];
  
  const mpesaService2 = require('./utils/mpesaService');
  console.log('   ✅ Fresh module imported');
  console.log('   🔍 validatePhoneNumber type:', typeof mpesaService2.validatePhoneNumber);
  
  if (mpesaService2.validatePhoneNumber) {
    console.log('   ✅ Function accessible in fresh import');
  } else {
    console.log('   ❌ Function not accessible in fresh import');
  }
} catch (error) {
  console.log('   ❌ Fresh import failed:', error.message);
}

console.log('\n═══════════════════════════════════════════════════════');
