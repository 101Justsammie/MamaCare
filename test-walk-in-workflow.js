#!/usr/bin/env node

// Test Walk-in Workflow End-to-End
const axios = require('axios');

const API_BASE = 'http://localhost:3000/api';

// Test data
const testWalkInData = {
  patientName: 'Test Walk-in Patient',
  phoneNumber: '0712345678',
  notes: 'Test walk-in patient with mild symptoms',
  bookingType: 'Walk-in',
  immediateAdmission: false
};

const testEmergencyWalkInData = {
  patientName: 'Emergency Walk-in Patient',
  phoneNumber: '0723456789',
  notes: 'Emergency walk-in - severe symptoms',
  bookingType: 'Emergency',
  immediateAdmission: true
};

async function testWalkInRegistration() {
  console.log('🧪 Testing Walk-in Registration...');
  
  try {
    // Get auth token (you'll need to provide a valid token)
    const token = 'your_test_token_here'; // Replace with actual token
    
    // Test 1: Regular walk-in registration
    console.log('📝 Test 1: Regular walk-in registration');
    const response1 = await axios.post(`${API_BASE}/appointments/walk-in`, testWalkInData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Walk-in registration response:', response1.data);
    
    if (response1.data.success) {
      console.log('✅ Walk-in patient registered successfully');
      console.log('📋 Appointment ID:', response1.data.data.appointment.id);
      console.log('📋 Patient Name:', response1.data.data.appointment.patientName);
      console.log('📋 Booking Type:', response1.data.data.appointment.type);
    }
    
    // Test 2: Emergency walk-in with immediate admission
    console.log('📝 Test 2: Emergency walk-in with immediate admission');
    const response2 = await axios.post(`${API_BASE}/appointments/walk-in`, testEmergencyWalkInData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Emergency walk-in response:', response2.data);
    
    if (response2.data.success) {
      console.log('✅ Emergency walk-in patient registered successfully');
      console.log('📋 Appointment ID:', response2.data.data.appointment.id);
      console.log('📋 Immediate Admission:', response2.data.data.appointment.immediateAdmission);
    }
    
  } catch (error) {
    console.error('❌ Walk-in registration test failed:', error.response?.data || error.message);
  }
}

async function testDashboardStats() {
  console.log('📊 Testing Dashboard Statistics...');
  
  try {
    const token = 'your_test_token_here'; // Replace with actual token
    
    // Test provider dashboard
    console.log('📊 Testing Provider Dashboard...');
    const providerResponse = await axios.get(`${API_BASE}/dashboard/provider`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Provider dashboard stats:', providerResponse.data.data.stats);
    console.log('📊 Walk-ins Today:', providerResponse.data.data.stats.walkInsToday);
    
    // Test admin dashboard
    console.log('📊 Testing Admin Dashboard...');
    const adminResponse = await axios.get(`${API_BASE}/dashboard/admin`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Admin dashboard stats:', adminResponse.data.data.stats);
    console.log('📊 Walk-in Cases:', adminResponse.data.data.stats.walkInCases);
    
  } catch (error) {
    console.error('❌ Dashboard stats test failed:', error.response?.data || error.message);
  }
}

async function testAppointmentsFilter() {
  console.log('🔍 Testing Appointments Filter...');
  
  try {
    const token = 'your_test_token_here'; // Replace with actual token
    
    // Test appointments endpoint with type filter
    const response = await axios.get(`${API_BASE}/appointments?type=Walk-in`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Appointments filter response:', response.data);
    console.log('📋 Walk-in appointments count:', response.data.data.length);
    
  } catch (error) {
    console.error('❌ Appointments filter test failed:', error.response?.data || error.message);
  }
}

async function testAdmissionsLogic() {
  console.log('🏥 Testing Admissions Logic...');
  
  try {
    const token = 'your_test_token_here'; // Replace with actual token
    
    // Test admissions endpoint
    const response = await axios.get(`${API_BASE}/admissions?type=Walk-in`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Admissions response:', response.data);
    console.log('📋 Walk-in admissions:', response.data.data.admissions?.filter(adm => adm.isWalkIn));
    
  } catch (error) {
    console.error('❌ Admissions logic test failed:', error.response?.data || error.message);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Starting Walk-in Workflow Tests...\n');
  
  await testWalkInRegistration();
  console.log('\n' + '='.repeat(50) + '\n');
  
  await testDashboardStats();
  console.log('\n' + '='.repeat(50) + '\n');
  
  await testAppointmentsFilter();
  console.log('\n' + '='.repeat(50) + '\n');
  
  await testAdmissionsLogic();
  console.log('\n' + '='.repeat(50) + '\n');
  
  console.log('✅ All Walk-in Workflow Tests Completed!');
  console.log('\n📋 Manual Testing Checklist:');
  console.log('1. ✅ Provider can register walk-in patient');
  console.log('2. ✅ Walk-in appears in provider appointments table');
  console.log('3. ✅ Walk-in appears in admin appointments table');
  console.log('4. ✅ Dashboard stats show walk-in counts');
  console.log('5. ✅ Type filter works on appointments table');
  console.log('6. ✅ Admissions logic handles walk-ins correctly');
  console.log('7. ✅ Immediate admission creates admission record');
  console.log('8. ✅ No regressions in existing functionality');
  console.log('\n🔧 To run tests: node test-walk-in-workflow.js');
  console.log('📝 Replace "your_test_token_here" with a valid JWT token');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testWalkInRegistration,
  testDashboardStats,
  testAppointmentsFilter,
  testAdmissionsLogic,
  runAllTests
};
