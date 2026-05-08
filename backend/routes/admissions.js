// Admission Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { createAdmission, getMyAdmission, getAllAdmissions, getActiveAdmissions, deleteBooking } = require('../controllers/admissionController');

// Public route for patient to create admission
router.post('/create', authenticateToken, authorizeRoles('patient'), createAdmission);

// Doctor route for walk-in patient admission
router.post('/walk-in', authenticateToken, authorizeRoles('doctor'), createAdmission);

// Patient routes
router.get('/my-admission', authenticateToken, authorizeRoles('patient'), getMyAdmission);

// Doctor/Admin routes
router.get('/all', authenticateToken, authorizeRoles('doctor', 'admin'), getAllAdmissions);
router.get('/active', authenticateToken, authorizeRoles('doctor', 'admin'), getActiveAdmissions);

// Delete booking route (doctor only)
router.delete('/booking/:appointment_id', authenticateToken, authorizeRoles('doctor'), deleteBooking);

module.exports = router;
