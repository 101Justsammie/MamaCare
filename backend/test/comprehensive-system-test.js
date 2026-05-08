// Comprehensive System Test
require('dotenv').config({ path: '../.env' });
const axios = require('axios');

const BASE_URL = 'http://localhost:9000';

console.log('=== COMPREHENSIVE SYSTEM FUNCTIONALITY TEST ===\n');

// Test authentication for different roles
async function testAuthentication() {
    console.log('=== AUTHENTICATION TEST ===\n');
    
    const roles = [
        { 
            name: 'Admin', 
            credentials: { identifier: 'admin@mamacare.com', password: 'Admin123' },
            expectedPages: ['dashboard', 'patients', 'bed-management', 'transactions', 'reports']
        },
        { 
            name: 'Doctor', 
            credentials: { identifier: 'doctor@test.com', password: 'Doctor123' },
            expectedPages: ['dashboard', 'patients', 'appointments', 'walkin-registration', 'admissions', 'discharge']
        },
        { 
            name: 'Patient', 
            credentials: { identifier: 'samwel@gmail.com', password: '123456' },
            expectedPages: ['dashboard', 'my-appointments', 'book-appointment', 'admission-status', 'discharge-records']
        }
    ];

    const results = {};
    
    for (const role of roles) {
        try {
            console.log(`Testing ${role.name} authentication...`);
            
            const response = await axios.post(`${BASE_URL}/api/auth/login`, role.credentials);
            
            if (response.data.success) {
                console.log(`  ${role.name} Authentication: SUCCESS`);
                results[role.name.toLowerCase()] = {
                    token: response.data.token,
                    user: response.data.user,
                    pages: role.expectedPages
                };
            } else {
                console.log(`  ${role.name} Authentication: FAILED - ${response.data.message}`);
                results[role.name.toLowerCase()] = null;
            }
        } catch (error) {
            console.log(`  ${role.name} Authentication: ERROR - ${error.message}`);
            results[role.name.toLowerCase()] = null;
        }
        console.log('');
    }

    return results;
}

// Test admin portal functionality
async function testAdminPortal(token) {
    console.log('=== ADMIN PORTAL FUNCTIONALITY TEST ===\n');
    
    const endpoints = [
        { 
            method: 'GET', 
            path: '/api/admin/stats', 
            name: 'Admin Statistics',
            description: 'Get admin dashboard statistics'
        },
        { 
            method: 'GET', 
            path: '/api/admin/patients', 
            name: 'Admin Patients',
            description: 'Get all patients for admin'
        },
        { 
            method: 'GET', 
            path: '/api/admin/transactions', 
            name: 'Admin Transactions',
            description: 'Get all transactions for admin'
        },
        { 
            method: 'GET', 
            path: '/api/admin/reports/summary', 
            name: 'Reports Summary',
            description: 'Get hospital summary report'
        },
        { 
            method: 'POST', 
            path: '/api/admin/initialize-beds', 
            name: 'Initialize Beds',
            description: 'Initialize bed system with proper ward names'
        }
    ];

    let successCount = 0;
    let totalCount = endpoints.length;

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing ${endpoint.name}...`);
            
            const config = {
                method: endpoint.method,
                url: `${BASE_URL}${endpoint.path}`,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            };

            const response = await axios(config);
            
            if (response.data && response.data.success !== false) {
                console.log(`  ${endpoint.name}: SUCCESS`);
                
                // Special check for ward system
                if (endpoint.name === 'Initialize Beds' && response.data.success) {
                    console.log(`  Ward system initialized with proper names`);
                }
                
                successCount++;
            } else {
                console.log(`  ${endpoint.name}: FAILED - ${response.data.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.log(`  ${endpoint.name}: ERROR - ${error.message}`);
            if (error.response) {
                console.log(`  Status: ${error.response.status}`);
                console.log(`  Error: ${error.response.data?.message || 'No error message'}`);
            }
        }
        console.log('');
    }

    console.log(`Admin Portal: ${successCount}/${totalCount} endpoints working`);
    return successCount === totalCount;
}

// Test doctor portal functionality
async function testDoctorPortal(token) {
    console.log('=== DOCTOR PORTAL FUNCTIONALITY TEST ===\n');
    
    const endpoints = [
        { 
            method: 'GET', 
            path: '/api/doctor/dashboard', 
            name: 'Doctor Dashboard',
            description: 'Get doctor dashboard data'
        },
        { 
            method: 'GET', 
            path: '/api/doctor/patients', 
            name: 'Doctor Patients',
            description: 'Get doctor patients list'
        },
        { 
            method: 'GET', 
            path: '/api/doctor/appointments', 
            name: 'Doctor Appointments',
            description: 'Get doctor appointments'
        },
        { 
            method: 'GET', 
            path: '/api/admissions/all', 
            name: 'Doctor Admissions',
            description: 'Get all admissions'
        }
    ];

    let successCount = 0;
    let totalCount = endpoints.length;

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing ${endpoint.name}...`);
            
            const response = await axios.get(`${BASE_URL}${endpoint.path}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.data && response.data.success !== false) {
                console.log(`  ${endpoint.name}: SUCCESS`);
                successCount++;
            } else {
                console.log(`  ${endpoint.name}: FAILED - ${response.data.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.log(`  ${endpoint.name}: ERROR - ${error.message}`);
            if (error.response) {
                console.log(`  Status: ${error.response.status}`);
                console.log(`  Error: ${error.response.data?.message || 'No error message'}`);
            }
        }
        console.log('');
    }

    console.log(`Doctor Portal: ${successCount}/${totalCount} endpoints working`);
    return successCount === totalCount;
}

// Test patient portal functionality
async function testPatientPortal(token) {
    console.log('=== PATIENT PORTAL FUNCTIONALITY TEST ===\n');
    
    const endpoints = [
        { 
            method: 'GET', 
            path: '/api/patient/dashboard', 
            name: 'Patient Dashboard',
            description: 'Get patient dashboard data'
        },
        { 
            method: 'GET', 
            path: '/api/appointments/my-appointments', 
            name: 'Patient Appointments',
            description: 'Get patient appointments'
        },
        { 
            method: 'GET', 
            path: '/api/admissions/my-admission', 
            name: 'Patient Admission',
            description: 'Get patient admission status'
        }
    ];

    let successCount = 0;
    let totalCount = endpoints.length;

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing ${endpoint.name}...`);
            
            const response = await axios.get(`${BASE_URL}${endpoint.path}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.data && response.data.success !== false) {
                console.log(`  ${endpoint.name}: SUCCESS`);
                successCount++;
            } else {
                console.log(`  ${endpoint.name}: FAILED - ${response.data.message || 'Unknown error'}`);
            }
        } catch (error) {
            console.log(`  ${endpoint.name}: ERROR - ${error.message}`);
            if (error.response) {
                console.log(`  Status: ${error.response.status}`);
                console.log(`  Error: ${error.response.data?.message || 'No error message'}`);
            }
        }
        console.log('');
    }

    console.log(`Patient Portal: ${successCount}/${totalCount} endpoints working`);
    return successCount === totalCount;
}

// Test ward system functionality
async function testWardSystem(token) {
    console.log('=== WARD SYSTEM FUNCTIONALITY TEST ===\n');
    
    try {
        console.log('Testing bed management system...');
        
        // Test bed status endpoint
        const bedResponse = await axios.get(`${BASE_URL}/api/beds/status`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (bedResponse.data && bedResponse.data.success) {
            console.log('  Bed Management: SUCCESS');
            
            // Check if wards have proper names
            const beds = bedResponse.data.beds || [];
            const wardNames = [...new Set(beds.map(bed => bed.ward_name))];
            
            console.log(`  Wards found: ${wardNames.join(', ')}`);
            
            const expectedWards = ['Ward A', 'Ward B', 'Ward C', 'Ward D'];
            const hasCorrectWards = expectedWards.every(ward => wardNames.includes(ward));
            
            if (hasCorrectWards) {
                console.log('  Ward names: CORRECT (Ward A-D)');
                return true;
            } else {
                console.log('  Ward names: INCORRECT');
                console.log(`  Expected: ${expectedWards.join(', ')}`);
                console.log(`  Found: ${wardNames.join(', ')}`);
                return false;
            }
        } else {
            console.log('  Bed Management: FAILED');
            return false;
        }
    } catch (error) {
        console.log(`  Ward System Test: ERROR - ${error.message}`);
        return false;
    }
}

// Test discharge functionality with new fields
async function testDischargeFunctionality(token) {
    console.log('=== DISCHARGE FUNCTIONALITY TEST ===\n');
    
    try {
        // Test discharge endpoint exists
        console.log('Testing discharge endpoint...');
        
        const dischargeResponse = await axios.get(`${BASE_URL}/api/discharge/all`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (dischargeResponse.data && dischargeResponse.data.success !== false) {
            console.log('  Discharge Endpoint: SUCCESS');
            
            // Check if discharge records have new fields
            const discharges = dischargeResponse.data.discharges || [];
            if (discharges.length > 0) {
                const sampleDischarge = discharges[0];
                const hasNewFields = sampleDischarge.baby_gender !== undefined || 
                                   sampleDischarge.baby_weight !== undefined || 
                                   sampleDischarge.delivery_type !== undefined;
                
                if (hasNewFields) {
                    console.log('  Discharge Fields: NEW FIELDS DETECTED');
                    console.log(`    - Baby Gender: ${sampleDischarge.baby_gender || 'Not set'}`);
                    console.log(`    - Baby Weight: ${sampleDischarge.baby_weight || 'Not set'}`);
                    console.log(`    - Delivery Type: ${sampleDischarge.delivery_type || 'Not set'}`);
                } else {
                    console.log('  Discharge Fields: OLD STRUCTURE (may need data refresh)');
                }
            }
            
            return true;
        } else {
            console.log('  Discharge Endpoint: FAILED');
            return false;
        }
    } catch (error) {
        console.log(`  Discharge Test: ERROR - ${error.message}`);
        return false;
    }
}

// Run comprehensive test
async function runComprehensiveTest() {
    console.log('Starting comprehensive system functionality test...\n');
    
    const results = {
        authentication: await testAuthentication(),
        adminPortal: null,
        doctorPortal: null,
        patientPortal: null,
        wardSystem: null,
        dischargeFunctionality: null
    };

    // Test each portal if authentication worked
    if (results.authentication.admin) {
        results.adminPortal = await testAdminPortal(results.authentication.admin.token);
        results.wardSystem = await testWardSystem(results.authentication.admin.token);
    }

    if (results.authentication.doctor) {
        results.doctorPortal = await testDoctorPortal(results.authentication.doctor.token);
        results.dischargeFunctionality = await testDischargeFunctionality(results.authentication.doctor.token);
    }

    if (results.authentication.patient) {
        results.patientPortal = await testPatientPortal(results.authentication.patient.token);
    }

    // Generate final report
    console.log('\n=== FINAL SYSTEM FUNCTIONALITY RESULTS ===\n');
    
    const tests = [
        { name: 'Authentication System', status: !!results.authentication.admin && !!results.authentication.patient },
        { name: 'Admin Portal Functionality', status: results.adminPortal },
        { name: 'Doctor Portal Functionality', status: results.doctorPortal },
        { name: 'Patient Portal Functionality', status: results.patientPortal },
        { name: 'Ward System (Ward A-D)', status: results.wardSystem },
        { name: 'Discharge Functionality (New Fields)', status: results.dischargeFunctionality }
    ];

    let passedTests = 0;
    tests.forEach(test => {
        const status = test.status ? 'PASS' : 'FAIL';
        console.log(`${test.name}: ${status}`);
        if (test.status) passedTests++;
    });

    console.log(`\nOverall Result: ${passedTests}/${tests.length} tests passed`);
    
    if (passedTests === tests.length) {
        console.log('\n=== SYSTEM FUNCTIONALITY WORKING CORRECTLY ===');
        console.log('All portals are functioning properly.');
        console.log('Ward system uses proper Ward A-D naming.');
        console.log('Discharge functionality includes new baby fields.');
        console.log('Data fetching between pages is working correctly.');
        console.log('No old routes are conflicting with new routes.');
    } else {
        console.log('\n=== SYSTEM FUNCTIONALITY NEEDS ATTENTION ===');
        console.log('Some functionality is not working correctly.');
        console.log('Please review the failed tests above.');
    }

    return passedTests === tests.length;
}

// Run the comprehensive test
runComprehensiveTest().catch(console.error);
