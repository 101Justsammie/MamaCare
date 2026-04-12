const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Appointment = require('../models/Appointment');
const mpesaService = require('../utils/mpesaService');
const { authenticate } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { logPaymentEvent, logMpesaTransaction } = require('../utils/logger');

// Initiate M-Pesa payment
router.post('/stk-push', authenticate, catchAsync(async (req, res) => {
  const { amount, phoneNumber, appointmentId, description } = req.body;

  // Validate input
  if (!amount || !phoneNumber || !appointmentId) {
    return res.status(400).json({
      success: false,
      message: 'Amount, phone number, and appointment ID are required'
    });
  }

  // Validate phone number
  if (!mpesaService.validatePhoneNumber(phoneNumber)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid Kenyan phone number format'
    });
  }

  // Validate amount
  if (!mpesaService.validateAmount(amount)) {
    return res.status(400).json({
      success: false,
      message: 'Amount must be between 1 and 70,000 KES'
    });
  }

  // Check if appointment exists and belongs to user
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'You can only pay for your own appointments'
    });
  }

  // Check if payment already exists for this appointment
  const existingPayment = await Payment.findOne({
    appointmentId,
    status: { $in: ['pending', 'processing', 'completed'] }
  });

  if (existingPayment) {
    return res.status(400).json({
      success: false,
      message: 'Payment already initiated for this appointment',
      paymentId: existingPayment._id
    });
  }

  // Create payment record
  const payment = new Payment({
    appointmentId,
    patientId: req.user.id,
    amount,
    phoneNumber,
    description: description || `Payment for appointment - ${appointment.formattedDate}`,
    paymentType: 'appointment_fee'
  });

  await payment.save();

  // Initiate STK Push
  try {
    const stkResponse = await mpesaService.initiateSTKPush({
      amount,
      phoneNumber,
      transactionId: payment.transactionId,
      accountReference: payment.transactionId,
      description: payment.description
    });

    // Update payment with M-Pesa details
    payment.mpesa.merchantRequestId = stkResponse.data.MerchantRequestID;
    payment.mpesa.checkoutRequestId = stkResponse.data.CheckoutRequestID;
    payment.mpesa.responseCode = stkResponse.data.ResponseCode;
    payment.mpesa.responseDescription = stkResponse.data.ResponseDescription;
    payment.mpesa.customerMessage = stkResponse.data.CustomerMessage;
    payment.status = 'processing';

    await payment.save();

    logPaymentEvent('PAYMENT_INITIATED', {
      paymentId: payment._id,
      transactionId: payment.transactionId,
      amount,
      phoneNumber,
      appointmentId,
      userId: req.user.id
    });

    res.status(200).json({
      success: true,
      message: 'Payment initiated successfully. Please check your phone for the STK push prompt.',
      data: {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        checkoutRequestID: stkResponse.data.CheckoutRequestID,
        customerMessage: stkResponse.data.CustomerMessage,
        amount: payment.amount,
        phoneNumber: payment.phoneNumber
      }
    });
  } catch (error) {
    // Mark payment as failed
    payment.status = 'failed';
    payment.failureReason = error.message;
    payment.failedAt = new Date();
    await payment.save();

    throw error;
  }
}));

// Query payment status
router.get('/status/:paymentId', authenticate, catchAsync(async (req, res) => {
  const { paymentId } = req.params;

  const payment = await Payment.findById(paymentId).populate('appointmentId');
  
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  if (payment.patientId.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'You can only check your own payment status'
    });
  }

  // If payment is still pending or processing, query M-Pesa status
  if (['pending', 'processing'].includes(payment.status) && payment.mpesa.checkoutRequestId) {
    try {
      const statusResponse = await mpesaService.queryTransactionStatus(payment.mpesa.checkoutRequestId);
      
      if (statusResponse.data.ResultCode === 0) {
        // Payment successful
        payment.status = 'completed';
        payment.completedAt = new Date();
        payment.callbackReceived = true;
        
        // Update appointment payment status
        if (payment.appointmentId) {
          payment.appointmentId.paymentStatus = 'paid';
          payment.appointmentId.status = 'confirmed';
          await payment.appointmentId.save();
        }
      } else if (statusResponse.data.ResultCode !== null) {
        // Payment failed
        payment.status = 'failed';
        payment.failedAt = new Date();
        payment.failureReason = statusResponse.data.ResultDesc;
        payment.callbackReceived = true;
      }

      await payment.save();
    } catch (error) {
      // Don't fail the request, just log the error
      logMpesaTransaction(payment.transactionId, 'STATUS_QUERY_FAILED', {
        error: error.message
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      paymentId: payment._id,
      transactionId: payment.transactionId,
      amount: payment.amount,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      initiatedAt: payment.initiatedAt,
      completedAt: payment.completedAt,
      failedAt: payment.failedAt,
      failureReason: payment.failureReason,
      mpesaReceiptNumber: payment.mpesa.mpesaReceiptNumber,
      appointment: payment.appointmentId ? {
        id: payment.appointmentId._id,
        date: payment.appointmentId.formattedDate,
        time: payment.appointmentId.formattedTime,
        type: payment.appointmentId.type
      } : null
    }
  });
}));

// M-Pesa callback endpoint
router.post('/callback', catchAsync(async (req, res) => {
  const mongoose = require('mongoose');
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();
    
    const callbackData = mpesaService.processCallback(req.body);
    const { CheckoutRequestID, ResultCode, ResultDesc, Amount, MpesaReceiptNumber, TransactionDate } = callbackData.data;

    // Find payment by checkout request ID
    const payment = await Payment.findOne({ 'mpesa.checkoutRequestId': CheckoutRequestID }).session(session);
    
    if (!payment) {
      await session.abortTransaction();
      session.endSession();
      logMpesaTransaction(CheckoutRequestID, 'PAYMENT_NOT_FOUND', { callbackData: req.body });
      return res.status(200).json({
        ResultCode: 1,
        ResultDesc: 'Payment not found'
      });
    }

    // Replay protection: Check if payment is already completed or failed
    if (payment.status === 'completed' || payment.status === 'failed') {
      await session.abortTransaction();
      session.endSession();
      logMpesaTransaction(CheckoutRequestID, 'DUPLICATE_CALLBACK', { 
        currentStatus: payment.status,
        callbackData: req.body 
      });
      return res.status(200).json({
        ResultCode: 0,
        ResultDesc: 'Payment already processed'
      });
    }

    payment.callbackReceived = true;

    if (ResultCode === 0) {
      // Payment successful
      payment.status = 'completed';
      payment.completedAt = new Date();
      payment.mpesa.mpesaReceiptNumber = MpesaReceiptNumber;
      payment.mpesa.transactionDate = TransactionDate;
      payment.mpesa.resultCode = ResultCode;
      payment.mpesa.resultDesc = ResultDesc;

      // Update appointment payment status
      const appointment = await Appointment.findById(payment.appointmentId).session(session);
      if (appointment) {
        appointment.paymentStatus = 'paid';
        appointment.status = 'confirmed';
        await appointment.save({ session });

        // Automatically create admission for paid appointments
        try {
          const Admission = require('../models/Admission');
          
          // Check if admission already exists
          const existingAdmission = await Admission.findOne({ 
            appointmentId: appointment._id 
          }).session(session);
          
          if (!existingAdmission) {
            // Create admission record
            const admissionData = {
              patientId: appointment.patientId,
              appointmentId: appointment._id,
              admissionType: appointment.type === 'Emergency Admission' ? 'emergency' : 'planned',
              expectedDischargeDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
              ward: 'maternity', // Default ward
              bedNumber: 'TBD', // To be assigned by provider
              diagnosis: {
                primary: appointment.type || 'Maternity care'
              },
              status: 'PENDING_ADMISSION'
            };

            const admission = new Admission(admissionData);
            await admission.save({ session });

            // Update appointment status to admission_pending
            await Appointment.findByIdAndUpdate(appointment._id, {
              status: 'admission_pending'
            }).session(session);

            logPaymentEvent('ADMISSION_CREATED', {
              paymentId: payment._id,
              appointmentId: appointment._id,
              admissionId: admission._id,
              patientId: appointment.patientId
            });
          }
        } catch (admissionError) {
          logPaymentEvent('ADMISSION_CREATION_FAILED', {
            paymentId: payment._id,
            appointmentId: appointment._id,
            error: admissionError.message
          });
        }
      }

      logPaymentEvent('PAYMENT_COMPLETED', {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        amount: Amount,
        mpesaReceiptNumber: MpesaReceiptNumber,
        appointmentId: payment.appointmentId
      });
    } else {
      // Payment failed
      payment.status = 'failed';
      payment.failedAt = new Date();
      payment.failureReason = ResultDesc;
      payment.mpesa.resultCode = ResultCode;
      payment.mpesa.resultDesc = ResultDesc;

      logPaymentEvent('PAYMENT_FAILED', {
        paymentId: payment._id,
        transactionId: payment.transactionId,
        resultCode: ResultCode,
        resultDesc: ResultDesc
      });
    }

    await payment.save({ session });

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    // Always respond with success to M-Pesa
    res.status(200).json({
      ResultCode: 0,
      ResultDesc: 'Callback received successfully'
    });
  } catch (error) {
    // Abort transaction on error
    await session.abortTransaction();
    session.endSession();
    
    logMpesaTransaction('CALLBACK_ERROR', 'error', {
      error: error.message,
      callbackData: req.body
    });

    // Still respond with success to avoid M-Pesa retries
    res.status(200).json({
      ResultCode: 0,
      ResultDesc: 'Callback received'
    });
  }
}));

// Get payment history for user
router.get('/history', authenticate, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  const filter = { patientId: req.user.id };
  if (status) {
    filter.status = status;
  }

  const payments = await Payment.find(filter)
    .populate('appointmentId', 'date time type')
    .sort({ initiatedAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Payment.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      payments,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get payment statistics (admin only)
router.get('/stats', authenticate, catchAsync(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }

  const { startDate, endDate } = req.query;
  
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate) : new Date();

  const stats = await Payment.getPaymentStats(start, end);
  const dailyRevenue = await Payment.getDailyRevenue();

  res.status(200).json({
    success: true,
    data: {
      stats,
      dailyRevenue
    }
  });
}));

// Refund payment (admin only)
router.post('/refund/:paymentId', authenticate, catchAsync(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }

  const { paymentId } = req.params;
  const { refundAmount, refundReason } = req.body;

  const payment = await Payment.findById(paymentId);
  
  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  if (payment.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Only completed payments can be refunded'
    });
  }

  if (refundAmount && refundAmount > payment.amount) {
    return res.status(400).json({
      success: false,
      message: 'Refund amount cannot exceed original payment amount'
    });
  }

  payment.status = 'refunded';
  payment.refundAmount = refundAmount || payment.amount;
  payment.refundReason = refundReason || 'Refunded by admin';
  payment.refundedAt = new Date();

  await payment.save();

  logPaymentEvent('PAYMENT_REFUNDED', {
    paymentId: payment._id,
    transactionId: payment.transactionId,
    refundAmount: payment.refundAmount,
    refundReason: payment.refundReason,
    adminId: req.user.id
  });

  res.status(200).json({
    success: true,
    message: 'Payment refunded successfully',
    data: payment
  });
}));

// ═══════════════════════════════════════════════════════════════════
// INITIATE STK PUSH - Already implemented above at line 20
// POST /api/mpesa/stk-push
// ========================
// Note: The secure STK push route with validation is already implemented
// starting at line 20 in this file. Use /api/mpesa/stk-push instead.

// ═════════════════════════════════════════════════════════════════════
// M-PESA CALLBACK - Already implemented securely above at line 219
// POST /api/mpesa/callback
// ========================
// Note: The secure callback with transaction support and replay protection
// is already implemented starting at line 219 in this file

// ========================
// QUERY TRANSACTION STATUS
// POST /api/mpesa/query
// ========================
router.post('/query', authenticate, catchAsync(async (req, res) => {
  try {
    const { checkoutRequestID } = req.body;

    if (!checkoutRequestID) {
      return res.status(400).json({
        success: false,
        message: 'CheckoutRequestID is required'
      });
    }

    console.log('🔍 Querying transaction status:', checkoutRequestID);

    const result = await mpesaService.queryTransactionStatus(checkoutRequestID);

    res.status(200).json(result);

  } catch (error) {
    console.error('❌ Query error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to query transaction status'
    });
  }
}));

// ═════════════════════════════════════════════════════════════════════
// TEST CALLBACK - For testing your callback handler locally
// POST /api/mpesa/test-callback
// ═══════════════════════════════════════════════════════════════════
router.post('/test-callback', async (req, res) => {
  try {
    console.log('🧪 Test callback received');

    // Sample M-Pesa callback data for successful payment
    const sampleCallback = {
      Body: {
        stkCallback: {
          MerchantRequestID: "29115-34620561-1",
          CheckoutRequestID: "ws_CO_191220191020363925",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1 },
              { Name: "MpesaReceiptNumber", Value: "NLJ7RT61SV" },
              { Name: "TransactionDate", Value: 20191219102115 },
              { Name: "PhoneNumber", Value: 254712345678 }
            ]
          }
        }
      }
    };

    const result = mpesaService.processCallback(sampleCallback);

    res.status(200).json({
      success: true,
      message: 'Test callback processed',
      data: result
    });

  } catch (error) {
    console.error('❌ Test callback error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
