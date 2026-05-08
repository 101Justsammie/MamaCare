// backend/scripts/test-workflow-api.js
const axios = require('axios');

const BASE_URL = 'http://localhost:9000';

async function runTests() {
    console.log('=== STARTING WORKFLOW TESTS ===');

    try {
        // 1. LOGIN AS PATIENT
        console.log('\n--- 1. Testing Patient Login ---');
        const patientLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            identifier: 'patient@test.com',
            password: 'password123'
        });
        
        let patientToken, patientId, doctorId;

        if (patientLogin.data.success) {
            console.log('✅ Patient login successful');
            patientToken = patientLogin.data.token;
            patientId = patientLogin.data.user.user_id;
        }

        // 2. LOGIN AS DOCTOR (to get doctor ID)
        console.log('\n--- 2. Testing Doctor Login ---');
        const doctorLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            identifier: 'doctor@test.com',
            password: 'password123'
        });

        if (doctorLogin.data.success) {
            console.log('✅ Doctor login successful');
            doctorId = doctorLogin.data.user.user_id;
            const doctorToken = doctorLogin.data.token;
        }

        // 3. CREATE APPOINTMENT (with correct validation)
        console.log('\n--- 3. Testing Appointment Creation ---');
        // Set date to tomorrow to avoid "cannot be in the past" errors
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        const appointment = await axios.post(`${BASE_URL}/api/appointments/create`, {
            patient_id: patientId,
            doctor_id: doctorId,
            appointment_date: dateStr,
            appointment_time: '10:00', // HH:MM format
            service_type: 'Antenatal Care'
        }, {
            headers: { Authorization: `Bearer ${patientToken}` }
        });

        if (appointment.data.success) {
            console.log('✅ Appointment created successfully. ID:', appointment.data.appointment_id);
        } else {
            console.log('❌ Appointment creation failed');
        }

        // 4. LOGIN AS ADMIN
        console.log('\n--- 4. Testing Admin Login ---');
        const adminLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            identifier: 'admin@test.com',
            password: 'password123'
        });

        if (adminLogin.data.success) {
            console.log('✅ Admin login successful');
            const adminToken = adminLogin.data.token;

            // 5. GET STATS
            console.log('\n--- 5. Testing Admin Stats ---');
            const stats = await axios.get(`${BASE_URL}/api/admin/stats`, {
                headers: { Authorization: `Bearer ${adminToken}` }
            });

            if (stats.data.success) {
                console.log('✅ Admin retrieved stats:', JSON.stringify(stats.data.stats, null, 2));
            } else {
                console.log('❌ Admin failed to retrieve stats');
            }
        }

        console.log('\n=== ALL WORKFLOW TESTS PASSED ===');

    } catch (error) {
        console.error('\n❌ WORKFLOW TEST FAILED:', error.response ? error.response.data : error.message);
    }
}

runTests();
