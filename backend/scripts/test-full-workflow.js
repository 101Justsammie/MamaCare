// backend/scripts/test-full-workflow.js
const axios = require('axios');

const BASE_URL = 'http://localhost:9000';

async function runFullWorkflow() {
    console.log('=== STARTING FULL END-TO-END WORKFLOW TEST ===');

    try {
        // 1. LOGIN AS PATIENT
        console.log('\n--- 1. Patient Login ---');
        const pLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            identifier: 'patient@test.com',
            password: 'password123'
        });
        const pToken = pLogin.data.token;
        const pId = pLogin.data.user.user_id;
        const pPhone = pLogin.data.user.phone_number;
        console.log('✅ Logged in as Patient');

        // 2. CREATE A REAL APPOINTMENT
        console.log('\n--- 2. Creating Real Appointment ---');
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dateStr = tomorrow.toISOString().split('T')[0];

        const apptResponse = await axios.post(`${BASE_URL}/api/appointments/create`, {
            patient_id: pId,
            doctor_id: "663a1234567890abcdef1234", // Dummy doctor ID
            appointment_date: dateStr,
            appointment_time: '10:00',
            service_type: 'Antenatal Care'
        }, {
            headers: { Authorization: `Bearer ${pToken}` }
        });

        if (!apptResponse.data.success) throw new Error('Appointment creation failed');
        const apptId = apptResponse.data.appointment_id;
        console.log('✅ Appointment created. ID:', apptId);

        // 3. INITIATE PAYMENT (Mocking the STK Push)
        console.log('\n--- 3. Initiating STK Push Simulation ---');
        const stkPush = await axios.post(`${BASE_URL}/api/mpesa/stkpush`, {
            phone: pPhone,
            amount: 25,
            appointment_id: apptId, 
            type: 'booking',
            booking_type: 'normal'
        }, {
            headers: { Authorization: `Bearer ${pToken}` }
        });

        if (!stkPush.data.success) throw new Error('STK Push failed');
        const checkoutId = stkPush.data.checkout_request_id;
        console.log('✅ STK Push initiated. CheckoutRequestID:', checkoutId);

        // 4. SIMULATE M-PESA CALLBACK (Success)
        console.log('\n--- 4. Simulating M-Pesa Success Callback ---');
        const callbackPayload = {
            Body: {
                stkCallback: {
                    MerchantRequestID: stkPush.data.merchant_request_id,
                    CheckoutRequestID: checkoutId,
                    ResultCode: 0,
                    ResultDesc: "The service was accepted successfully",
                    CallbackMetadata: {
                        Item: [
                            { Name: "Amount", Value: 25.00 },
                            { Name: "MpesaReceiptNumber", Value: "NLJ7RT6P9Z" },
                            { Name: "TransactionDate", Value: 20260507145000 },
                            { Name: "PhoneNumber", Value: pPhone }
                        ]
                    }
                }
            }
        };

        const callbackResponse = await axios.post(`${BASE_URL}/api/mpesa/callback`, callbackPayload);
        console.log('✅ Callback response:', callbackResponse.data.message);
        console.log('✅ Banner message:', callbackResponse.data.banner_message);

        // 5. VERIFY ADMISSION
        console.log('\n--- 5. Verifying Automated Admission ---');
        const admissionStatus = await axios.get(`${BASE_URL}/api/admissions/my-admission`, {
            headers: { Authorization: `Bearer ${pToken}` }
        });

        if (admissionStatus.data.success && admissionStatus.data.admitted) {
            const adm = admissionStatus.data.admission;
            console.log('✅ SUCCESS: Patient automatically admitted!');
            console.log(`📍 Location: Ward ${adm.ward_number}, Bed ${adm.bed_number}`);
            console.log(`📅 Date: ${adm.admission_date}`);
        } else {
            console.log('❌ FAILED: Admission not found or not created');
        }

        // 6. LOGIN AS DOCTOR & VERIFY
        console.log('\n--- 6. Doctor Verification ---');
        const dLogin = await axios.post(`${BASE_URL}/api/auth/login`, {
            identifier: 'doctor@test.com',
            password: 'password123'
        });
        const dToken = dLogin.data.token;

        const activeAdmissions = await axios.get(`${BASE_URL}/api/admissions/active`, {
            headers: { Authorization: `Bearer ${dToken}` }
        });

        const found = activeAdmissions.data.admissions.some(a => a.patient_id === pId);
        if (found) {
            console.log('✅ SUCCESS: Doctor sees the new admission in active list');
        } else {
            console.log('❌ FAILED: Doctor does not see the new admission');
        }

        console.log('\n=== FULL WORKFLOW TEST COMPLETED SUCCESSFULLY ===');

    } catch (error) {
        console.error('\n❌ FULL WORKFLOW TEST FAILED:', error.response ? error.response.data : error.message);
    }
}

runFullWorkflow();
