// Bed Management Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { 
    initializeBeds, 
    getAllBeds, 
    getAvailableBeds, 
    assignBed, 
    releaseBed, 
    getBedStatistics,
    getBedsByWard
} = require('../controllers/bedController');

// POST /api/beds/initialize - Initialize beds (admin only)
router.post('/initialize', authenticateToken, authorizeRoles('admin'), initializeBeds);

// GET /api/beds - Get all beds with status (doctor/admin)
router.get('/', authenticateToken, authorizeRoles('doctor', 'admin'), getAllBeds);

// GET /api/beds/available - Get available beds (doctor/admin)
router.get('/available', authenticateToken, authorizeRoles('doctor', 'admin'), getAvailableBeds);

// GET /api/beds/availability/:ward - Get beds for a specific ward (doctor/admin)
router.get('/availability/:ward', authenticateToken, authorizeRoles('doctor', 'admin'), getBedsByWard);

// POST /api/beds/assign - Assign bed to patient (doctor/admin)
router.post('/assign', authenticateToken, authorizeRoles('doctor', 'admin'), assignBed);

// POST /api/beds/release - Release bed when patient discharged (doctor/admin)
router.post('/release', authenticateToken, authorizeRoles('doctor', 'admin'), releaseBed);

// GET /api/beds/statistics - Get bed statistics (doctor/admin)
router.get('/statistics', authenticateToken, authorizeRoles('doctor', 'admin'), getBedStatistics);

module.exports = router;
