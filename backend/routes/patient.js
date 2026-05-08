// Patient Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { getDashboard, getAdmissionStatus, getDischargeRecords, getAppointments, createPatient } = require('../controllers/patientController');
const { getDatabase } = require('../config/database');

// Apply authentication middleware to all routes
router.use(authenticateToken);

// GET /api/patient/dashboard - Get patient dashboard data
router.get('/dashboard', authorizeRoles('patient'), getDashboard);

// GET /api/patient/appointments - Get patient appointments
router.get('/appointments', authorizeRoles('patient'), getAppointments);

router.get('/admission-status', authorizeRoles('patient'), getAdmissionStatus);

// GET /api/patient/discharge-records - Get discharge records
router.get('/discharge-records', authorizeRoles('patient'), getDischargeRecords);

// POST /api/patients - Create patient account (for doctor walk-in registration)
router.post('/patients', authorizeRoles('doctor', 'admin'), createPatient);

module.exports = router;
