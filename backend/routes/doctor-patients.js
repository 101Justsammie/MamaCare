// Doctor Patient Routes - For doctors to access patient information
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { getDatabase, ObjectId } = require('../config/database');

// Apply authentication and role-based middleware to all routes
router.use(authenticateToken);
router.use(authorizeRoles('doctor', 'admin'));

// GET /api/patients/all - Get all patients (for doctors)
router.get('/all', async (req, res) => {
    try {
        const db = getDatabase();
        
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
        console.error('Get all patients error:', error);
        res.status(500).json({ success: false, message: 'Error loading patients' });
    }
});

// GET /api/patients/:id - Get specific patient details
router.get('/:id', async (req, res) => {
    try {
        const patientId = req.params.id;
        const db = getDatabase();
        
        const patient = await db.collection('users')
            .findOne({ 
                user_id: patientId,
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
            });
        
        if (!patient) {
            return res.status(404).json({ success: false, message: 'Patient not found' });
        }
        
        res.json({ success: true, patient });
    } catch (error) {
        console.error('Get patient details error:', error);
        res.status(500).json({ success: false, message: 'Error loading patient details' });
    }
});

// GET /api/patients/:id/medical-history - Get patient medical history
router.get('/:id/medical-history', async (req, res) => {
    try {
        const patientId = req.params.id;
        const db = getDatabase();
        
        // Get patient's appointments
        const appointments = await db.collection('appointments')
            .find({ patient_id: patientId })
            .sort({ appointment_date: -1 })
            .toArray();
        
        // Get patient's admissions
        const admissions = await db.collection('admissions')
            .find({ patient_id: patientId })
            .sort({ admission_date: -1 })
            .toArray();
        
        // Get patient's discharge records
        const dischargeRecords = await db.collection('discharge_records')
            .find({ patient_id: patientId })
            .sort({ discharge_date: -1 })
            .toArray();
        
        res.json({ 
            success: true, 
            medical_history: {
                appointments,
                admissions,
                discharge_records
            }
        });
    } catch (error) {
        console.error('Get medical history error:', error);
        res.status(500).json({ success: false, message: 'Error loading medical history' });
    }
});

// GET /api/patients/:id/appointments - Get patient appointments
router.get('/:id/appointments', async (req, res) => {
    try {
        const patientId = req.params.id;
        const db = getDatabase();
        
        const appointments = await db.collection('appointments')
            .find({ patient_id: patientId })
            .sort({ appointment_date: -1 })
            .toArray();
        
        res.json({ success: true, appointments });
    } catch (error) {
        console.error('Get patient appointments error:', error);
        res.status(500).json({ success: false, message: 'Error loading appointments' });
    }
});

// POST /api/patients/:id/notes - Add doctor notes for patient
router.post('/:id/notes', async (req, res) => {
    try {
        const patientId = req.params.id;
        const { note, type } = req.body;
        const doctorId = req.user.user_id;
        
        if (!note) {
            return res.status(400).json({ success: false, message: 'Note is required' });
        }
        
        const db = getDatabase();
        
        const result = await db.collection('doctor_notes').insertOne({
            patient_id: patientId,
            doctor_id: doctorId,
            note: note,
            type: type || 'general',
            created_at: new Date()
        });
        
        res.json({ success: true, note_id: result.insertedId });
    } catch (error) {
        console.error('Add doctor notes error:', error);
        res.status(500).json({ success: false, message: 'Error adding note' });
    }
});

// GET /api/patients/:id/notes - Get doctor notes for patient
router.get('/:id/notes', async (req, res) => {
    try {
        const patientId = req.params.id;
        const db = getDatabase();
        
        const notes = await db.collection('doctor_notes')
            .find({ patient_id: patientId })
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, notes });
    } catch (error) {
        console.error('Get doctor notes error:', error);
        res.status(500).json({ success: false, message: 'Error loading notes' });
    }
});

module.exports = router;
