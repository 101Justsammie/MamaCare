// Discharge Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { processDischarge, getMyDischargeRecords, getAllDischargeRecords } = require('../controllers/dischargeController');

// Doctor/Admin routes
router.post('/process', authenticateToken, authorizeRoles('doctor', 'admin'), processDischarge);
router.get('/all', authenticateToken, authorizeRoles('doctor', 'admin'), getAllDischargeRecords);

// Patient route
router.get('/my-records', authenticateToken, authorizeRoles('patient'), getMyDischargeRecords);

module.exports = router;
