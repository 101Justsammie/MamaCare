// Doctor Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { registerWalkIn, getWalkInPaymentStatus } = require('../controllers/doctorController');
const { getDatabase } = require('../config/database');

// Apply authentication middleware to all routes
router.use(authenticateToken);

// POST /api/doctor/register-walk-in - Register walk-in patient (doctor or admin)
router.post('/register-walk-in', authorizeRoles('doctor', 'admin'), registerWalkIn);

// GET /api/doctor/walk-in-payment-status/:id - Get walk-in payment status (doctor or admin)
router.get('/walk-in-payment-status/:id', authorizeRoles('doctor', 'admin'), getWalkInPaymentStatus);


// GET /api/doctor/patients - Get doctor's patients (doctor only)
router.get('/patients', authorizeRoles('doctor'), async (req, res) => {
    try {
        const db = getDatabase();
        const doctorId = req.user.user_id;
        
        // Get all patients (for now, return all patients - can be filtered by doctor later)
        const patients = await db.collection('users')
            .find({ 
                role: 'patient',
                is_active: true 
            })
            .project({
                user_id: 1,
                full_name: 1,
                email: 1,
                phone: 1,
                id_number: 1,
                role: 1,
                created_at: 1,
                updated_at: 1,
                is_active: 1
            })
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, patients });
    } catch (error) {
        console.error('Get doctor patients error:', error);
        res.status(500).json({ success: false, message: 'Error loading patients' });
    }
});

// GET /api/doctor/appointments - Get doctor's appointments (doctor only)
router.get('/appointments', authorizeRoles('doctor'), async (req, res) => {
    try {
        const db = getDatabase();
        const doctorId = req.user.user_id;
        
        // Get all appointments (for now, return all appointments - can be filtered by doctor later)
        const appointments = await db.collection('appointments')
            .find({})
            .sort({ appointment_date: -1 })
            .toArray();
        
        res.json({ success: true, appointments });
    } catch (error) {
        console.error('Get doctor appointments error:', error);
        res.status(500).json({ success: false, message: 'Error loading appointments' });
    }
});

module.exports = router;
