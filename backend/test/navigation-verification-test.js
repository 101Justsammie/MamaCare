// Navigation Structure Verification Test
require('dotenv').config({ path: '../.env' });
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:9000';

console.log('=== NAVIGATION STRUCTURE VERIFICATION TEST ===\n');

// Expected navigation structures for each portal
const expectedNavigation = {
    admin: [
        { name: 'Dashboard', icon: 'fas fa-home', href: 'dashboard.html' },
        { name: 'Patients', icon: 'fas fa-users', href: 'patients.html' },
        { name: 'Bed Management', icon: 'fas fa-bed', href: 'bed-management.html' },
        { name: 'Transactions', icon: 'fas fa-money-check-alt', href: 'transactions.html' },
        { name: 'Reports', icon: 'fas fa-chart-bar', href: 'reports.html' }
    ],
    doctor: [
        { name: 'Dashboard', icon: 'fas fa-home', href: 'dashboard.html' },
        { name: 'Patient Information', icon: 'fas fa-users', href: 'patients.html' },
        { name: 'Patient Appointments', icon: 'fas fa-calendar-alt', href: 'appointments.html' },
        { name: 'Walk-in Registration', icon: 'fas fa-user-plus', href: 'walkin-registration.html' },
        { name: 'Admissions', icon: 'fas fa-bed', href: 'admissions.html' },
        { name: 'Discharge Patients', icon: 'fas fa-file-medical', href: 'discharge.html' }
    ],
    patient: [
        { name: 'Dashboard', icon: 'fas fa-home', href: 'dashboard.html' },
        { name: 'My Appointments', icon: 'fas fa-calendar-check', href: 'my-appointments.html' },
        { name: 'Book Appointment', icon: 'fas fa-plus-circle', href: 'book-appointment.html' },
        { name: 'Admission Status', icon: 'fas fa-bed', href: 'admission-status.html' },
        { name: 'Discharge Records', icon: 'fas fa-file-medical', href: 'discharge-records.html' }
    ]
};

// Check if file exists
function fileExists(filePath) {
    try {
        return fs.existsSync(filePath);
    } catch (error) {
        return false;
    }
}

// Extract navigation from HTML file
function extractNavigationFromFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const navMatch = content.match(/<nav[^>]*class="sidebar-nav"[^>]*>([\s\S]*?)<\/nav>/);
        
        if (!navMatch) {
            return [];
        }
        
        const navContent = navMatch[1];
        const linkMatches = navContent.matchAll(/<a[^>]*href="([^"]*)"[^>]*class="nav-item[^"]*"[^>]*>([\s\S]*?)<\/a>/g);
        
        const navigation = [];
        for (const match of linkMatches) {
            const href = match[1];
            const linkContent = match[2];
            const iconMatch = linkContent.match(/<i[^>]*class="([^"]*)"[^>]*><\/i>/);
            const textMatch = linkContent.match(/>([^<]+)</);
            
            if (href && textMatch) {
                navigation.push({
                    href: href,
                    icon: iconMatch ? iconMatch[1] : '',
                    text: textMatch[1].trim()
                });
            }
        }
        
        return navigation;
    } catch (error) {
        console.error(`Error reading ${filePath}:`, error.message);
        return [];
    }
}

// Test admin portal navigation
function testAdminNavigation() {
    console.log('=== ADMIN PORTAL NAVIGATION VERIFICATION ===\n');
    
    const adminPages = ['dashboard.html', 'patients.html', 'bed-management.html', 'transactions.html', 'reports.html'];
    const adminDir = path.join(__dirname, '../../public/pages/admin');
    
    let allConsistent = true;
    const results = {};
    
    console.log('Expected Admin Navigation:');
    expectedNavigation.admin.forEach(item => {
        console.log(`- ${item.name} (${item.icon}) -> ${item.href}`);
    });
    console.log('');
    
    for (const page of adminPages) {
        const filePath = path.join(adminDir, page);
        
        if (!fileExists(filePath)) {
            console.log(`  ${page}: FILE NOT FOUND`);
            allConsistent = false;
            continue;
        }
        
        const navigation = extractNavigationFromFile(filePath);
        results[page] = navigation;
        
        // Check if navigation matches expected structure
        let pageConsistent = true;
        const missingLinks = [];
        const extraLinks = [];
        
        // Check for expected links
        expectedNavigation.admin.forEach(expected => {
            const found = navigation.find(nav => 
                nav.href === expected.href && 
                nav.text.trim() === expected.name
            );
            if (!found) {
                missingLinks.push(expected.name);
                pageConsistent = false;
            }
        });
        
        // Check for extra links
        navigation.forEach(nav => {
            if (nav.href !== '#' && nav.href !== '#') {
                const expected = expectedNavigation.admin.find(exp => exp.href === nav.href);
                if (!expected) {
                    extraLinks.push(nav.text);
                }
            }
        });
        
        if (pageConsistent && missingLinks.length === 0) {
            console.log(`  ${page}: CONSISTENT`);
        } else {
            console.log(`  ${page}: INCONSISTENT`);
            if (missingLinks.length > 0) {
                console.log(`    Missing: ${missingLinks.join(', ')}`);
            }
            if (extraLinks.length > 0) {
                console.log(`    Extra: ${extraLinks.join(', ')}`);
            }
            allConsistent = false;
        }
    }
    
    console.log(`\nAdmin Portal Navigation: ${allConsistent ? 'CONSISTENT' : 'INCONSISTENT'}`);
    return allConsistent;
}

// Test doctor portal navigation
function testDoctorNavigation() {
    console.log('\n=== DOCTOR PORTAL NAVIGATION VERIFICATION ===\n');
    
    const doctorPages = ['dashboard.html', 'patients.html', 'appointments.html', 'walkin-registration.html', 'admissions.html', 'discharge.html'];
    const doctorDir = path.join(__dirname, '../../public/pages/doctor');
    
    let allConsistent = true;
    const results = {};
    
    console.log('Expected Doctor Navigation:');
    expectedNavigation.doctor.forEach(item => {
        console.log(`- ${item.name} (${item.icon}) -> ${item.href}`);
    });
    console.log('');
    
    for (const page of doctorPages) {
        const filePath = path.join(doctorDir, page);
        
        if (!fileExists(filePath)) {
            console.log(`  ${page}: FILE NOT FOUND`);
            allConsistent = false;
            continue;
        }
        
        const navigation = extractNavigationFromFile(filePath);
        results[page] = navigation;
        
        // Check if navigation matches expected structure
        let pageConsistent = true;
        const missingLinks = [];
        const extraLinks = [];
        
        // Check for expected links
        expectedNavigation.doctor.forEach(expected => {
            const found = navigation.find(nav => 
                nav.href === expected.href && 
                nav.text.trim() === expected.name
            );
            if (!found) {
                missingLinks.push(expected.name);
                pageConsistent = false;
            }
        });
        
        // Check for extra links
        navigation.forEach(nav => {
            if (nav.href !== '#' && nav.href !== '#') {
                const expected = expectedNavigation.doctor.find(exp => exp.href === nav.href);
                if (!expected) {
                    extraLinks.push(nav.text);
                }
            }
        });
        
        if (pageConsistent && missingLinks.length === 0) {
            console.log(`  ${page}: CONSISTENT`);
        } else {
            console.log(`  ${page}: INCONSISTENT`);
            if (missingLinks.length > 0) {
                console.log(`    Missing: ${missingLinks.join(', ')}`);
            }
            if (extraLinks.length > 0) {
                console.log(`    Extra: ${extraLinks.join(', ')}`);
            }
            allConsistent = false;
        }
    }
    
    console.log(`\nDoctor Portal Navigation: ${allConsistent ? 'CONSISTENT' : 'INCONSISTENT'}`);
    return allConsistent;
}

// Test patient portal navigation
function testPatientNavigation() {
    console.log('\n=== PATIENT PORTAL NAVIGATION VERIFICATION ===\n');
    
    const patientPages = ['dashboard.html', 'my-appointments.html', 'book-appointment.html', 'admission-status.html', 'discharge-records.html'];
    const patientDir = path.join(__dirname, '../../public/pages/patient');
    
    let allConsistent = true;
    const results = {};
    
    console.log('Expected Patient Navigation:');
    expectedNavigation.patient.forEach(item => {
        console.log(`- ${item.name} (${item.icon}) -> ${item.href}`);
    });
    console.log('');
    
    for (const page of patientPages) {
        const filePath = path.join(patientDir, page);
        
        if (!fileExists(filePath)) {
            console.log(`  ${page}: FILE NOT FOUND`);
            allConsistent = false;
            continue;
        }
        
        const navigation = extractNavigationFromFile(filePath);
        results[page] = navigation;
        
        // Check if navigation matches expected structure
        let pageConsistent = true;
        const missingLinks = [];
        const extraLinks = [];
        
        // Check for expected links
        expectedNavigation.patient.forEach(expected => {
            const found = navigation.find(nav => 
                nav.href === expected.href && 
                nav.text.trim() === expected.name
            );
            if (!found) {
                missingLinks.push(expected.name);
                pageConsistent = false;
            }
        });
        
        // Check for extra links
        navigation.forEach(nav => {
            if (nav.href !== '#' && nav.href !== '#') {
                const expected = expectedNavigation.patient.find(exp => exp.href === nav.href);
                if (!expected) {
                    extraLinks.push(nav.text);
                }
            }
        });
        
        if (pageConsistent && missingLinks.length === 0) {
            console.log(`  ${page}: CONSISTENT`);
        } else {
            console.log(`  ${page}: INCONSISTENT`);
            if (missingLinks.length > 0) {
                console.log(`    Missing: ${missingLinks.join(', ')}`);
            }
            if (extraLinks.length > 0) {
                console.log(`    Extra: ${extraLinks.join(', ')}`);
            }
            allConsistent = false;
        }
    }
    
    console.log(`\nPatient Portal Navigation: ${allConsistent ? 'CONSISTENT' : 'INCONSISTENT'}`);
    return allConsistent;
}

// Test for duplicate files
function testForDuplicateFiles() {
    console.log('\n=== DUPLICATE FILES VERIFICATION ===\n');
    
    const portals = ['admin', 'doctor', 'patient'];
    let duplicatesFound = false;
    
    for (const portal of portals) {
        const portalDir = path.join(__dirname, '../../public/pages', portal);
        
        try {
            const files = fs.readdirSync(portalDir).filter(file => file.endsWith('.html'));
            const fileMap = new Map();
            
            console.log(`\n${portal.toUpperCase()} Portal Files:`);
            files.forEach(file => {
                console.log(`- ${file}`);
                
                // Check for similar filenames (case-insensitive, ignoring hyphens/underscores)
                const normalized = file.toLowerCase().replace(/[-_]/g, '');
                if (fileMap.has(normalized)) {
                    console.log(`  DUPLICATE DETECTED: ${file} is similar to ${fileMap.get(normalized)}`);
                    duplicatesFound = true;
                } else {
                    fileMap.set(normalized, file);
                }
            });
        } catch (error) {
            console.log(`Error reading ${portal} directory: ${error.message}`);
        }
    }
    
    console.log(`\nDuplicate Files: ${duplicatesFound ? 'FOUND' : 'NONE FOUND'}`);
    return !duplicatesFound;
}

// Test logout functionality
function testLogoutFunctionality() {
    console.log('\n=== LOGOUT FUNCTIONALITY VERIFICATION ===\n');
    
    const portals = ['admin', 'doctor', 'patient'];
    let logoutWorking = true;
    
    for (const portal of portals) {
        const portalDir = path.join(__dirname, '../../public/pages', portal);
        
        try {
            const files = fs.readdirSync(portalDir).filter(file => file.endsWith('.html'));
            
            console.log(`\n${portal.toUpperCase()} Portal Logout Verification:`);
            
            for (const file of files) {
                const filePath = path.join(portalDir, file);
                const content = fs.readFileSync(filePath, 'utf8');
                
                // Check for logout function
                const hasLogoutFunction = content.includes('function logout()');
                const hasLogoutButton = content.includes('onclick="logout()"');
                const redirectsToHome = content.includes('window.location.href = \'../../home.html\'');
                
                if (hasLogoutFunction && hasLogoutButton && redirectsToHome) {
                    console.log(`  ${file}: LOGOUT WORKING`);
                } else {
                    console.log(`  ${file}: LOGOUT ISSUES`);
                    if (!hasLogoutFunction) console.log(`    Missing logout function`);
                    if (!hasLogoutButton) console.log(`    Missing logout button`);
                    if (!redirectsToHome) console.log(`    Incorrect redirect target`);
                    logoutWorking = false;
                }
            }
        } catch (error) {
            console.log(`Error checking ${portal} logout: ${error.message}`);
            logoutWorking = false;
        }
    }
    
    console.log(`\nLogout Functionality: ${logoutWorking ? 'WORKING' : 'ISSUES FOUND'}`);
    return logoutWorking;
}

// Run comprehensive verification
async function runComprehensiveVerification() {
    console.log('Starting comprehensive navigation structure verification...\n');
    
    const results = {
        adminNavigation: testAdminNavigation(),
        doctorNavigation: testDoctorNavigation(),
        patientNavigation: testPatientNavigation(),
        duplicateFiles: testForDuplicateFiles(),
        logoutFunctionality: testLogoutFunctionality()
    };

    console.log('\n=== FINAL NAVIGATION VERIFICATION RESULTS ===\n');
    
    const tests = [
        { name: 'Admin Portal Navigation', status: results.adminNavigation },
        { name: 'Doctor Portal Navigation', status: results.doctorNavigation },
        { name: 'Patient Portal Navigation', status: results.patientNavigation },
        { name: 'Duplicate Files Check', status: results.duplicateFiles },
        { name: 'Logout Functionality', status: results.logoutFunctionality }
    ];

    let passedTests = 0;
    tests.forEach(test => {
        const status = test.status ? 'PASS' : 'FAIL';
        console.log(`${test.name}: ${status}`);
        if (test.status) passedTests++;
    });

    console.log(`\nOverall Result: ${passedTests}/${tests.length} tests passed`);
    
    if (passedTests === tests.length) {
        console.log('\n=== NAVIGATION SYSTEM WORKING CORRECTLY ===');
        console.log('All portal navigation structures are consistent.');
        console.log('No duplicate files found.');
        console.log('Logout functionality working correctly.');
        console.log('All navigation links reference correct files.');
    } else {
        console.log('\n=== NAVIGATION SYSTEM NEEDS ATTENTION ===');
        console.log('Some navigation structures have issues.');
        console.log('Please review the failed tests above.');
    }

    return passedTests === tests.length;
}

// Run the verification
runComprehensiveVerification().catch(console.error);
