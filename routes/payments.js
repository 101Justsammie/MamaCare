const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { validationRules, handleValidationErrors } = require('../middleware/validation');

// Get payment history
router.get('/history', authenticate, catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  
  let filter = { patientId: req.user.id };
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

// Get payment details
router.get('/:id', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('appointmentId', 'date time type')
    .populate('patientId', 'firstName lastName email');

  if (!payment) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  // Check authorization
  if (payment.patientId._id.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'You can only view your own payments'
    });
  }

  res.status(200).json({
    success: true,
    data: { payment }
  });
}));

// Get all payments (Admin only)
router.get('/admin/payments', authenticate, authorize('admin'), catchAsync(async (req, res) => {
  try {
    const { page = 1, limit = 50, status } = req.query;
    
    let filter = {};
    if (status) filter.status = status;

    const payments = await Payment.find(filter)
      .populate('patientId', 'firstName lastName phoneNumber')
      .populate('appointmentId', 'type date time')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payment.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: payments,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching admin payments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments'
    });
  }
}));

module.exports = router;
