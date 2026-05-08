// Appointment Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { 
    validateAppointmentBooking, 
    validateMongoId, 
    preventDuplicateBooking,
    rateLimit,
    sanitizeInput 
} = require('../middlewares/validation');
const { createAppointment, getMyAppointments, getPaymentStatus, getAllAppointments, completeAppointment, cancelAppointment } = require('../controllers/appointmentController');

// Apply authentication and security middleware to all routes
router.use(authenticateToken);
router.use(sanitizeInput);

// Apply rate limiting to appointment creation
router.post('/create', rateLimit(5, 60 * 1000)); // 5 appointments per minute

// POST /api/appointments/create - Create new appointment
router.post('/create', validateAppointmentBooking, preventDuplicateBooking, createAppointment);

// GET /api/appointments/my-appointments - Get user's appointments
router.get('/my-appointments', getMyAppointments);

// GET /api/appointments/all - Get all appointments (for doctors)
router.get('/all', authorizeRoles('doctor', 'admin'), getAllAppointments);

// GET /api/appointments/payment-status/:id - Get payment status for appointment
router.get('/payment-status/:id', validateMongoId('id'), getPaymentStatus);

// DELETE /api/appointments/cancel/:id - Cancel appointment (alternative method)
router.delete('/cancel/:id', validateMongoId('id'), cancelAppointment);

// PUT /api/appointments/:id/complete - Mark appointment as completed
router.put('/:id/complete', validateMongoId('id'), authorizeRoles('doctor'), completeAppointment);

// PUT /api/appointments/:id/cancel - Cancel appointment
router.put('/:id/cancel', validateMongoId('id'), cancelAppointment);

module.exports = router;
