// Patient Controller
const { getDatabase, ObjectId } = require('../config/database');

// Get patient appointments
const getAppointments = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        const appointments = await db.collection('appointments')
            .find({ patient_id: patientId })
            .sort({ appointment_date: -1 })
            .toArray();
        
        res.json({
            success: true,
            appointments: appointments
        });
    } catch (error) {
        console.error('Appointments error:', error);
        res.status(500).json({ success: false, message: 'Error loading appointments' });
    }
};

// Get patient dashboard data
const getDashboard = async (req, res) => {
    try {
        const userId = req.user.user_id;
        
        const db = getDatabase();
        
        const appointments = await db.collection('appointments').countDocuments({
            patient_id: userId,
            appointment_date: { $gte: new Date() }
        });
        
        const admission = await db.collection('admissions').findOne({
            patient_id: userId,
            is_discharged: false
        });
        
        res.json({
            success: true,
            name: req.user.full_name,
            upcoming_appointments: appointments,
            admitted: admission ? true : false,
            admission_details: admission || null
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ success: false, message: 'Error loading dashboard' });
    }
};

// Get admission status
const getAdmissionStatus = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        const admission = await db.collection('admissions').findOne({
            patient_id: patientId,
            is_discharged: false
        });
        
        if (!admission) {
            return res.json({ success: false, message: 'No active admission found' });
        }
        
        res.json({ success: true, admitted: true, admission });
    } catch (error) {
        console.error('Admission status error:', error);
        res.status(500).json({ success: false, message: 'Error loading admission status' });
    }
};

// Get discharge records
const getDischargeRecords = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        const records = await db.collection('admissions').find({
            patient_id: patientId,
            is_discharged: true
        }).sort({ discharge_date: -1 }).toArray();
        
        res.json({ success: true, records });
    } catch (error) {
        console.error('Discharge records error:', error);
        res.status(500).json({ success: false, message: 'Error loading discharge records' });
    }
};

// Create patient account (for doctor walk-in registration)
const createPatient = async (req, res) => {
    try {
        const { full_name, email, phone, id_number, password } = req.body;
        
        const db = getDatabase();
        
        // Check if patient already exists
        const existingPatient = await db.collection('users').findOne({
            $or: [
                { id_number: id_number },
                { email: email }
            ]
        });
        
        if (existingPatient) {
            return res.status(400).json({ success: false, message: 'Patient already exists' });
        }
        
        // Create new patient
        const result = await db.collection('users').insertOne({
            full_name,
            email,
            phone,
            id_number,
            password,
            role: 'patient',
            is_active: true,
            created_at: new Date()
        });
        
        res.json({ success: true, user_id: result.insertedId });
    } catch (error) {
        console.error('Patient creation error:', error);
        res.status(500).json({ success: false, message: 'Failed to create patient' });
    }
};

module.exports = {
    getDashboard,
    getAppointments,
    getAdmissionStatus,
    getDischargeRecords,
    createPatient
};
