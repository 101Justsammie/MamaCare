// M-Pesa Service
const { getDatabase, ObjectId } = require('../config/database');
const axios = require('axios');
const { assignFirstAvailableBed } = require('../utils/bedAllocator');

// Get OAuth Token
const getOAuthToken = async () => {
    try {
        const consumer_key = process.env.MPESA_CONSUMER_KEY;
        const consumer_secret = process.env.MPESA_CONSUMER_SECRET;
        const url = process.env.MPESA_ENVIRONMENT === 'production' 
            ? 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials'
            : 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
        
        const auth = Buffer.from(`${consumer_key}:${consumer_secret}`).toString('base64');
        
        const response = await axios.get(url, {
            headers: {
                'Authorization': `Basic ${auth}`
            }
        });
        
        return response.data.access_token;
    } catch (error) {
        console.error('OAuth token error:', error);
        throw new Error('Failed to get OAuth token');
    }
};

// Process STK Push
const processStkPush = async (req, res) => {
    let result = null;
    
    try {
        const { phone, amount, appointment_id, type, booking_type } = req.body;
        
        // Validate phone number format
        if (!phone || !phone.match(/^254[0-9]{9}$/)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid phone number format. Use 254XXXXXXXXX' 
            });
        }
        
        const db = getDatabase();
        
        // Validate booking amount
        const validAmounts = {
            'normal': 25,
            'emergency': 35
        };
        
        if (booking_type && validAmounts[booking_type] && amount !== validAmounts[booking_type]) {
            return res.status(400).json({
                success: false,
                message: `Invalid amount for ${booking_type} booking. Expected KES ${validAmounts[booking_type]}, got KES ${amount}`
            });
        }
        
        // Create transaction record only if database is available
        if (db) {
            try {
                result = await db.collection('mpesa_transactions').insertOne({
                    phone_number: phone,
                    amount: amount,
                    related_id: appointment_id,
                    transaction_type: type || 'booking',
                    booking_type: booking_type || 'normal',
                    status: 'pending',
                    created_at: new Date()
                });
                
                console.log('=== TRANSACTION CREATED ===');
                console.log('Transaction ID:', result.insertedId);
                console.log('Phone:', phone);
                console.log('Amount:', amount);
                console.log('Booking Type:', booking_type || 'normal');
                console.log('=== END TRANSACTION CREATION ===');
                
                // Generate appropriate banner message
                const bannerMessage = booking_type === 'emergency' 
                    ? `EMERGENCY PAYMENT INITIATED: KES ${amount} for walk-in patient`
                    : `PAYMENT INITIATED: KES ${amount} for ${booking_type || 'normal'} booking`;
                
                console.log('=== BANNER MESSAGE ===');
                console.log(bannerMessage);
                console.log('=== END BANNER ===');
                
                // If database insert failed, continue with STK push anyway (for testing)
            } catch (dbError) {
                console.error('Database insert error:', dbError);
                // Continue without database for testing
            }
        }
        
        // Get OAuth token
        const accessToken = await getOAuthToken();
        
        // STK Push request
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');
        const second = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}${hour}${minute}${second}`;
        const password = Buffer.from(
            `${process.env.MPESA_BUSINESS_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
        ).toString('base64');
        
        const stkUrl = process.env.MPESA_ENVIRONMENT === 'production'
            ? 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest'
            : 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';
        
        // === STK PUSH AUDIT LOGGING ===
        console.log("=== STK PUSH AUDIT ===");
        console.log("1. ENV MPESA_CALLBACK_URL:", process.env.MPESA_CALLBACK_URL);
        console.log("2. ENV CALLBACK_URL (alt):", process.env.CALLBACK_URL);
        console.log("3. ENV MPESA_BUSINESS_SHORTCODE:", process.env.MPESA_BUSINESS_SHORTCODE);
        console.log("4. ENV MPESA_ENVIRONMENT:", process.env.MPESA_ENVIRONMENT);
        console.log("=== END AUDIT ===");
        
        const stkPayload = {
            BusinessShortCode: process.env.MPESA_BUSINESS_SHORTCODE,
            Password: password,
            Timestamp: timestamp,
            TransactionType: 'CustomerPayBillOnline',
            Amount: amount,
            PartyA: phone,
            PartyB: process.env.MPESA_BUSINESS_SHORTCODE,
            PhoneNumber: phone,
            CallBackURL: process.env.MPESA_CALLBACK_URL,
            AccountReference: appointment_id || 'MAMACARE',
            TransactionDesc: `${type || 'booking'} payment`
        };
        
        console.log("=== STK PAYLOAD AUDIT ===");
        console.log("Full STK Payload:", JSON.stringify(stkPayload, null, 2));
        console.log("=== END PAYLOAD AUDIT ===");
        
                
        const response = await axios.post(stkUrl, stkPayload, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        
                
        if (response.data.ResponseCode === '0') {
            // === STK RESPONSE AUDIT LOGGING ===
            console.log("=== STK RESPONSE AUDIT ===");
            console.log("1. Full Safaricom Response:", JSON.stringify(response.data, null, 2));
            console.log("2. CheckoutRequestID:", response.data.CheckoutRequestID);
            console.log("3. MerchantRequestID:", response.data.MerchantRequestID);
            console.log("4. ResponseCode:", response.data.ResponseCode);
            console.log("5. Transaction ID to update:", result.insertedId);
            console.log("=== END STK RESPONSE ===");
            
            // Update transaction with M-Pesa details
            await db.collection('mpesa_transactions').updateOne(
                { _id: result.insertedId },
                { 
                    $set: { 
                        merchant_request_id: response.data.MerchantRequestID,
                        checkout_request_id: response.data.CheckoutRequestID,
                        updated_at: new Date()
                    }
                }
            );
            
            console.log("=== TRANSACTION UPDATE AUDIT ===");
            console.log("Updated transaction with CheckoutRequestID:", response.data.CheckoutRequestID);
            console.log("=== END TRANSACTION UPDATE ===");
            
            res.json({ 
                success: true, 
                message: 'STK Push initiated successfully',
                transaction_id: result.insertedId,
                merchant_request_id: response.data.MerchantRequestID,
                checkout_request_id: response.data.CheckoutRequestID,
                phone: phone,
                amount: amount
            });
        } else {
            // Update transaction status to failed
            await db.collection('mpesa_transactions').updateOne(
                { _id: result.insertedId },
                { 
                    $set: { 
                        status: 'failed',
                        error_message: response.data.ResponseDescription,
                        updated_at: new Date()
                    }
                }
            );
            
            res.status(400).json({ 
                success: false, 
                message: response.data.ResponseDescription || 'STK Push failed',
                error_code: response.data.ResponseCode
            });
        }
        
    } catch (error) {
        console.error('STK Push error:', error);
        
        // Update transaction status to failed
        if (result && result.insertedId) {
            try {
                const db = getDatabase();
                await db.collection('mpesa_transactions').updateOne(
                    { _id: result.insertedId },
                    { 
                        $set: { 
                            status: 'failed',
                            error_message: error.message,
                            updated_at: new Date()
                        }
                    }
                );
            } catch (updateError) {
                console.error('Failed to update transaction status:', updateError);
            }
        }
        
        res.status(500).json({ 
            success: false, 
            message: 'STK Push failed: ' + error.message 
        });
    }
};

// Process callback (for M-Pesa webhook)
const processCallback = async (req, res) => {
    try {
        // Handle raw body parsing for malformed JSON
        let callbackData;
        try {
            console.log('M-Pesa callback received:', JSON.stringify(req.body, null, 2));
            callbackData = req.body;
        } catch (jsonError) {
            console.error('JSON parsing error:', jsonError);
            console.log('Raw request body:', req.body);
            
            // Try to parse raw body manually if available
            if (req.rawBody) {
                try {
                    callbackData = JSON.parse(req.rawBody);
                    console.log('Successfully parsed raw body');
                } catch (rawBodyError) {
                    console.error('Raw body parsing failed:', rawBodyError);
                    return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
                }
            } else {
                return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
            }
        }
        
        const { Body } = callbackData;
        const { stkCallback } = Body;
        
        if (!stkCallback) {
            console.error('Invalid callback format - missing stkCallback');
            return res.status(400).json({ success: false, message: 'Invalid callback format' });
        }
        
        const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;
        
        // === CALLBACK LOOKUP AUDIT ===
        console.log("=== CALLBACK LOOKUP AUDIT ===");
        console.log("1. Full Callback Body:", JSON.stringify(req.body, null, 2));
        console.log("2. Extracted stkCallback:", JSON.stringify(stkCallback, null, 2));
        console.log("3. CheckoutRequestID from callback:", CheckoutRequestID);
        console.log("4. MerchantRequestID from callback:", MerchantRequestID);
        console.log("5. ResultCode:", ResultCode);
        console.log("6. Searching DB with CheckoutRequestID:", CheckoutRequestID);
        
        const db = getDatabase();
        
        // Find transaction by checkout request ID
        const transaction = await db.collection('mpesa_transactions').findOne({
            checkout_request_id: CheckoutRequestID
        });
        
        console.log("7. Transaction found:", transaction ? "YES" : "NO");
        if (transaction) {
            console.log("8. Found transaction:", JSON.stringify(transaction, null, 2));
        } else {
            console.log("8. No transaction found in DB");
            
            // Debug: Show what's actually in the database
            const allTransactions = await db.collection('mpesa_transactions').find().limit(5).sort({ created_at: -1 }).toArray();
            console.log("9. Recent transactions in DB:", JSON.stringify(allTransactions, null, 2));
        }
        console.log("=== END CALLBACK LOOKUP ===");
        
        if (!transaction) {
            console.error('Transaction not found for CheckoutRequestID:', CheckoutRequestID);
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        
        // IDEMPOTENCY CHECK: If callback already processed, return success to prevent duplicate processing
        if (transaction.callback_received_at) {
            console.log('Duplicate callback detected for CheckoutRequestID:', CheckoutRequestID);
            return res.json({ success: true, message: 'Callback already processed' });
        }
        
        console.log("=== STATUS UPDATE AUDIT ===");
        console.log("STEP 1: Determining payment status...");
        console.log("ResultCode:", ResultCode);
        console.log("ResultDesc:", ResultDesc);
        
        // Determine payment status
        let status = 'failed';
        let error_message = ResultDesc || null;
        
        if (ResultCode === '0' || ResultCode === 0) {
            status = 'completed';
            error_message = null;
            console.log("Payment status: COMPLETED");
        } else if (ResultCode === '1032' || ResultCode === '1037' || ResultCode === '2001' ||
                   ResultCode === 1032 || ResultCode === 1037 || ResultCode === 2001) {
            // Common M-Pesa cancellation codes
            status = 'cancelled';
            error_message = 'Transaction cancelled by user';
            console.log("Payment status: CANCELLED");
        } else {
            status = 'failed';
            error_message = ResultDesc || 'Transaction failed';
            console.log("Payment status: FAILED");
        }
        
        console.log("DEBUG: ResultCode type:", typeof ResultCode);
        console.log("DEBUG: ResultCode value:", ResultCode);
        console.log("DEBUG: ResultCode === '0':", ResultCode === '0');
        console.log("DEBUG: ResultCode === 0:", ResultCode === 0);
        
        console.log("STEP 2: Extracting payment details...");
        console.log("Final status determined:", status);
        
        // Extract payment details if successful
        let amount = transaction.amount;
        let phone_number = transaction.phone_number;
        
        if (CallbackMetadata && CallbackMetadata.Item) {
            const amountItem = CallbackMetadata.Item.find(item => item.Name === 'Amount');
            const phoneItem = CallbackMetadata.Item.find(item => item.Name === 'PhoneNumber');
            
            if (amountItem) amount = amountItem.Value;
            if (phoneItem) phone_number = phoneItem.Value;
        }
        
        console.log("STEP 3: Updating transaction status...");
        console.log("Updating transaction _id:", transaction._id);
        console.log("New status:", status);
        
        // Update transaction status
        const updateResult = await db.collection('mpesa_transactions').updateOne(
            { _id: transaction._id },
            { 
                $set: { 
                    status: status,
                    result_code: ResultCode,
                    result_desc: ResultDesc,
                    callback_received_at: new Date(),
                    updated_at: new Date(),
                    error_message: error_message
                }
            }
        );
        
        console.log("STEP 4: Transaction update result:", updateResult);
        console.log("Modified count:", updateResult.modifiedCount);
        
        // If payment is successful, update related record and create admission
        if (status === 'completed' && (transaction.transaction_type === 'booking' || transaction.transaction_type === 'walk-in')) {
            console.log(`STEP 5: Payment completed - updating ${transaction.transaction_type}...`);
            
            let patientId = null;
            let amountVal = amount;

            if (transaction.transaction_type === 'booking') {
                // Update appointment payment status - only if related_id is valid ObjectId
                let appointmentId = null;
                try {
                    appointmentId = new ObjectId(transaction.related_id);
                } catch (e) {
                    console.error("Invalid appointment ID in transaction:", transaction.related_id);
                }

                if (appointmentId) {
                    const appointmentUpdateResult = await db.collection('appointments').updateOne(
                        { _id: appointmentId },
                        { 
                            $set: { 
                                payment_status: 'paid',
                                booking_status: 'confirmed',
                                booking_confirmed: true,
                                payment_amount: amount,
                                payment_phone: phone_number,
                                updated_at: new Date()
                            }
                        }
                    );
                    
                    const appointment = await db.collection('appointments').findOne({ _id: appointmentId });
                    if (appointment) patientId = appointment.patient_id;
                }
            } else if (transaction.transaction_type === 'walk-in') {
                // Update walk-in registration status
                let walkInId = null;
                try {
                    walkInId = new ObjectId(transaction.related_id);
                } catch (e) {
                    console.error("Invalid walk-in ID in transaction:", transaction.related_id);
                }

                if (walkInId) {
                    await db.collection('walk_in_registrations').updateOne(
                        { _id: walkInId },
                        { 
                            $set: { 
                                status: 'confirmed',
                                payment_status: 'paid',
                                updated_at: new Date()
                            }
                        }
                    );
                    
                    const walkIn = await db.collection('walk_in_registrations').findOne({ _id: walkInId });
                    if (walkIn) patientId = walkIn.patient_id;
                }
            }
            
            if (patientId) {
                // Check if patient already has active admission
                const existingAdmission = await db.collection('admissions').findOne({
                    patient_id: patientId,
                    is_discharged: false
                });
                
                if (!existingAdmission) {
                    try {
                        console.log("STEP 5.1: Finding available bed for patient:", patientId);
                        
                        // Find and assign available bed using consolidated utility
                        const assignedBed = await assignFirstAvailableBed();
                        
                        if (assignedBed) {
                            console.log(`STEP 5.2: Bed found - Ward: ${assignedBed.ward_number}, Bed: ${assignedBed.bed_number}`);
                            
                            // Generate unique admission number
                            const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                            const randomNum = Math.floor(1000 + Math.random() * 9000);
                            const admissionNumber = `ADM-${dateCode}-${randomNum}`;

                            // Create admission record with full metadata for UI
                            const admissionRecord = {
                                admissionNumber: admissionNumber,
                                patient_id: patientId,
                                ward_number: assignedBed.ward_number,
                                bed_number: assignedBed.bed_number,
                                booking_type: transaction.booking_type || 'normal',
                                payment_amount: amountVal,
                                admission_date: new Date(),
                                is_discharged: false,
                                status: 'admitted',
                                payment_status: 'paid',
                                delivery_type: 'Normal',
                                patient_type: transaction.transaction_type === 'walk-in' ? 'walk-in' : 'normal',
                                created_at: new Date(),
                                doctor_name: 'Dr. Available',
                                doctor_phone: 'Ext: 1234',
                                nurse_name: 'Nurse Assigned',
                                nurse_phone: 'Ext: 5678'
                            };
                            
                            console.log(`STEP 5.3: Creating admission record...`);
                            const admissionResult = await db.collection('admissions').insertOne(admissionRecord);
                            
                            console.log(`STEP 5.4: Updating bed status to occupied...`);
                            // Update bed status to occupied
                            const bedUpdateResult = await db.collection('beds').updateOne(
                                { _id: assignedBed._id },
                                { 
                                    $set: { 
                                        status: 'occupied',
                                        patient_id: patientId,
                                        assigned_date: new Date()
                                    }
                                }
                            );
                            
                            console.log(`=== AUTOMATED ADMISSION SUCCESS ===`);
                            console.log(`Admission ID: ${admissionResult.insertedId}`);
                            console.log(`Admission Number: ${admissionNumber}`);
                            console.log(`Patient: ${patientId}`);
                            console.log(`Bed: ${assignedBed.ward_number} - ${assignedBed.bed_number}`);
                            console.log(`Bed Update: ${bedUpdateResult.modifiedCount} beds updated`);
                            console.log(`Transaction Type: ${transaction.transaction_type}`);
                            console.log(`Booking Type: ${transaction.booking_type || 'normal'}`);
                            console.log(`=== END ADMISSION AUDIT ===`);
                        } else {
                            console.error("=== ADMISSION FAILED: NO BEDS AVAILABLE ===");
                            console.error("Check if beds collection is initialized and has available beds");
                            
                            // Debug: Check bed inventory
                            const bedCount = await db.collection('beds').countDocuments({ status: 'available' });
                            console.error(`Available beds in system: ${bedCount}`);
                            
                            const allBeds = await db.collection('beds').find({}).limit(5).toArray();
                            console.error(`Sample beds from DB:`, JSON.stringify(allBeds, null, 2));
                        }
                    } catch (admissionError) {
                        console.error("=== ADMISSION CREATION ERROR ===");
                        console.error(`Error: ${admissionError.message}`);
                        console.error(`Stack: ${admissionError.stack}`);
                        console.error("Patient was charged but admission not created - MANUAL INTERVENTION REQUIRED");
                        
                        // Store error for debugging
                        await db.collection('admission_errors').insertOne({
                            patient_id: patientId,
                            appointment_id: appointmentId,
                            error_message: admissionError.message,
                            transaction_id: transaction._id,
                            created_at: new Date()
                        }).catch(e => console.error('Failed to log admission error:', e));
                    }
                } else {
                    console.log("=== ADMISSION SKIPPED: PATIENT ALREADY ADMITTED ===");
                    console.log(`Existing Admission ID: ${existingAdmission._id}`);
                }
            }
        } else {
            console.log("STEP 5: Payment not completed or unsupported type - skipping update");
        }
        
        console.log("STEP 7: Sending callback response...");
        console.log("Final status being returned:", status);
        
        // Generate payment status banner message for frontend
        let bannerMessage = '';
        if (status === 'completed') {
            bannerMessage = `✅ PAYMENT SUCCESSFUL: KES ${amount} received for ${transaction.transaction_type || 'booking'}`;
        } else if (status === 'failed') {
            bannerMessage = `❌ PAYMENT FAILED: Transaction declined for ${transaction.transaction_type || 'booking'}`;
        } else if (status === 'cancelled') {
            bannerMessage = `⚠️ PAYMENT CANCELLED: Transaction cancelled for ${transaction.transaction_type || 'booking'}`;
        }
        
        console.log("=== PAYMENT STATUS BANNER ===");
        console.log(bannerMessage);
        console.log("=== END BANNER ===");
        
        res.json({ success: true, message: 'Callback processed successfully', status: status, merchant_request_id: MerchantRequestID, checkout_request_id: CheckoutRequestID, banner_message: bannerMessage });
        
        console.log("=== END STATUS UPDATE AUDIT ===");
    } catch (error) {
        console.error('Callback error:', error);
        res.status(500).json({ success: false, message: 'Callback processing failed: ' + error.message, stack: error.stack });
    }
};

module.exports = {
    processStkPush,
    processCallback
};
