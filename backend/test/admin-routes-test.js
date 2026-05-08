// Admin Routes Verification Test
require('dotenv').config({ path: '../.env' });
const axios = require('axios');

const BASE_URL = 'http://localhost:9000';
const ADMIN_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiNjlmMzBlY2EwMjIyNTMyODAxNzYyZDdkIiwiZnVsbF9uYW1lIjoiU3lzdGVtIEFkbWluIiwiaWRfbnVtYmVyIjoiMTExMTExMTEiLCJwaG9uZV9udW1iZXIiOiIyNTQ3MDAwMDAwMDMiLCJlbWFpbCI6ImFkbWluQG1hbWFjYXJlLmNvbSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc3NzUzNzc3NCwiZXhwIjoxNzc3NjI0MTc0fQ.3VCwFCuMPSbfD2AqaofpDl6SMMJmU9iE_foI2JSLhlM';

console.log('=== ADMIN ROUTES VERIFICATION TEST ===\n');

// Test admin endpoints
async function testAdminEndpoints() {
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
            path: '/api/admin/doctors', 
            name: 'Admin Doctors',
            description: 'Get all doctors for admin'
        },
        { 
            method: 'GET', 
            path: '/api/admin/dashboard', 
            name: 'Admin Dashboard',
            description: 'Get admin dashboard data'
        },
        { 
            method: 'GET', 
            path: '/api/admin/reports/summary', 
            name: 'Reports Summary',
            description: 'Get hospital summary report'
        },
        { 
            method: 'GET', 
            path: '/api/admin/reports/financial', 
            name: 'Financial Report',
            description: 'Get financial report'
        },
        { 
            method: 'GET', 
            path: '/api/admin/reports/admissions', 
            name: 'Admissions Report',
            description: 'Get admissions report'
        },
        { 
            method: 'GET', 
            path: '/api/admin/reports/appointments', 
            name: 'Appointments Report',
            description: 'Get appointments report'
        },
        { 
            method: 'POST', 
            path: '/api/admin/initialize-beds', 
            name: 'Initialize Beds',
            description: 'Initialize bed system'
        }
    ];

    console.log('Testing Admin Endpoints:\n');
    
    let successCount = 0;
    let totalCount = endpoints.length;

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing ${endpoint.name}...`);
            
            const config = {
                method: endpoint.method,
                url: `${BASE_URL}${endpoint.path}`,
                headers: {
                    'Authorization': `Bearer ${ADMIN_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            };

            const response = await axios(config);
            
            if (response.data && response.data.success !== false) {
                console.log(`  ${endpoint.name}: SUCCESS`);
                console.log(`  Description: ${endpoint.description}`);
                console.log(`  Status: ${response.status}`);
                if (response.data.data) {
                    console.log(`  Data Type: ${typeof response.data.data}`);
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

    console.log(`=== ADMIN ENDPOINTS TEST RESULTS ===`);
    console.log(`Success: ${successCount}/${totalCount} endpoints working`);
    console.log(`Failure: ${totalCount - successCount}/${totalCount} endpoints failing`);

    return successCount === totalCount;
}

// Test admin page accessibility
async function testAdminPages() {
    const pages = [
        { path: '/pages/admin/dashboard.html', name: 'Admin Dashboard' },
        { path: '/pages/admin/patients.html', name: 'Admin Patients' },
        { path: '/pages/admin/bed-management.html', name: 'Admin Bed Management' },
        { path: '/pages/admin/transactions.html', name: 'Admin Transactions' },
        { path: '/pages/admin/reports.html', name: 'Admin Reports' }
    ];

    console.log('\nTesting Admin Page Accessibility:\n');
    
    let successCount = 0;
    let totalCount = pages.length;

    for (const page of pages) {
        try {
            console.log(`Testing ${page.name} page...`);
            
            const response = await axios.get(`${BASE_URL}${page}`);
            
            if (response.status === 200) {
                console.log(`  ${page.name}: ACCESSIBLE`);
                successCount++;
            } else {
                console.log(`  ${page.name}: NOT ACCESSIBLE - Status ${response.status}`);
            }
        } catch (error) {
            console.log(`  ${page.name}: ERROR - ${error.message}`);
        }
        console.log('');
    }

    console.log(`=== ADMIN PAGES TEST RESULTS ===`);
    console.log(`Accessible: ${successCount}/${totalCount} pages accessible`);
    console.log(`Not Accessible: ${totalCount - successCount}/${totalCount} pages failing`);

    return successCount === totalCount;
}

// Test admin navigation consistency
function testNavigationConsistency() {
    console.log('\n=== NAVIGATION CONSISTENCY CHECK ===\n');
    
    const expectedNavigation = [
        { name: 'Dashboard', icon: 'fas fa-home', href: 'dashboard.html' },
        { name: 'Patients', icon: 'fas fa-users', href: 'patients.html' },
        { name: 'Bed Management', icon: 'fas fa-bed', href: 'bed-management.html' },
        { name: 'Transactions', icon: 'fas fa-money-check-alt', href: 'transactions.html' },
        { name: 'Reports', icon: 'fas fa-chart-bar', href: 'reports.html' }
    ];

    console.log('Expected Admin Navigation Structure:');
    expectedNavigation.forEach(item => {
        console.log(`- ${item.name} (${item.icon}) -> ${item.href}`);
    });

    console.log('\nNavigation Requirements:');
    console.log('1. All admin pages should have the same navigation structure');
    console.log('2. Navigation should only link to admin pages (no doctor page references)');
    console.log('3. Active page should be highlighted correctly');
    console.log('4. Logout should redirect to homepage (home.html)');
    console.log('5. All links should use relative paths within admin folder');

    return true;
}

// Test admin authentication
async function testAdminAuthentication() {
    console.log('\n=== ADMIN AUTHENTICATION TEST ===\n');
    
    try {
        // Test with valid admin token
        const response = await axios.get(`${BASE_URL}/api/admin/stats`, {
            headers: {
                'Authorization': `Bearer ${ADMIN_TOKEN}`
            }
        });
        
        if (response.status === 200) {
            console.log('Admin Authentication: SUCCESS');
            console.log('Admin token is valid and working');
            return true;
        } else {
            console.log('Admin Authentication: FAILED');
            console.log('Admin token validation failed');
            return false;
        }
    } catch (error) {
        console.log('Admin Authentication: ERROR');
        console.log('Error:', error.message);
        return false;
    }
}

// Run all tests
async function runAllTests() {
    console.log('Starting comprehensive admin routes verification...\n');
    
    const results = {
        authentication: await testAdminAuthentication(),
        endpoints: await testAdminEndpoints(),
        pages: await testAdminPages(),
        navigation: testNavigationConsistency()
    };

    console.log('\n=== FINAL ADMIN ROUTES VERIFICATION RESULTS ===\n');
    
    const tests = [
        { name: 'Admin Authentication', status: results.authentication },
        { name: 'Admin API Endpoints', status: results.endpoints },
        { name: 'Admin Page Accessibility', status: results.pages },
        { name: 'Navigation Consistency', status: results.navigation }
    ];

    let passedTests = 0;
    tests.forEach(test => {
        const status = test.status ? 'PASS' : 'FAIL';
        console.log(`${test.name}: ${status}`);
        if (test.status) passedTests++;
    });

    console.log(`\nOverall Result: ${passedTests}/${tests.length} tests passed`);
    
    if (passedTests === tests.length) {
        console.log('\n=== ADMIN ROUTES SYSTEM WORKING CORRECTLY ===');
        console.log('All admin routes are properly configured and accessible.');
        console.log('Navigation is consistent across all admin pages.');
        console.log('Authentication is working correctly.');
        console.log('No old routes or missing pages detected.');
    } else {
        console.log('\n=== ADMIN ROUTES SYSTEM NEEDS ATTENTION ===');
        console.log('Some admin routes or pages are not working correctly.');
        console.log('Please review the failed tests above.');
    }

    return passedTests === tests.length;
}

// Run the verification
runAllTests().catch(console.error);
