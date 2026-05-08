// Admin Controller
const { getDatabase, ObjectId } = require('../config/database');

// Get admin statistics
const getStats = async (req, res) => {
    try {
        const db = getDatabase();
        
        // Get total patients
        const totalPatients = await db.collection('users').countDocuments({ role: 'patient' });
        
        // Get total doctors
        const totalDoctors = await db.collection('users').countDocuments({ role: 'doctor' });
        
        // Get total appointments
        const totalAppointments = await db.collection('appointments').countDocuments();
        
        // Get today's appointments
        const todayStart = new Date(new Date().setHours(0, 0, 0, 0));
        const todayEnd = new Date(new Date().setHours(23, 59, 59, 999));
        const todayAppointments = await db.collection('appointments').countDocuments({
            appointment_date: { $gte: todayStart, $lt: todayEnd }
        });
        
        // Get active admissions
        const activeAdmissions = await db.collection('admissions').countDocuments({ is_discharged: false });
        
        // Get bed statistics
        const totalBeds = await db.collection('beds').countDocuments();
        const occupiedBeds = await db.collection('beds').countDocuments({ status: 'occupied' });
        const availableBeds = totalBeds - occupiedBeds;
        
        // Get today's transactions
        const todayTransactions = await db.collection('mpesa_transactions').countDocuments({
            created_at: { $gte: todayStart, $lt: todayEnd }
        });
        
        // Get emergency walk-ins (admissions with patient_type='walk-in' created today)
        const emergencyWalkins = await db.collection('admissions').countDocuments({
            patient_type: 'walk-in',
            created_at: { $gte: todayStart, $lt: todayEnd }
        });
        
        // Get discharged today
        const dischargedToday = await db.collection('admissions').countDocuments({
            is_discharged: true,
            discharge_date: { $gte: todayStart, $lt: todayEnd }
        });
        
        // Get total revenue (from M-Pesa transactions)
        const totalRevenue = await db.collection('mpesa_transactions').aggregate([
            { $match: { status: 'completed' } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]).toArray();
        
        res.json({
            success: true,
            stats: {
                total_patients: totalPatients,
                total_doctors: totalDoctors,
                total_appointments: totalAppointments,
                today_appointments: todayAppointments,
                active_admissions: activeAdmissions,
                available_beds: availableBeds,
                occupied_beds: occupiedBeds,
                today_transactions: todayTransactions,
                emergency_walkins: emergencyWalkins,
                discharged_today: dischargedToday,
                total_revenue: totalRevenue[0]?.total || 0
            }
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ success: false, message: 'Error loading statistics' });
    }
};

// Get transactions
const getTransactions = async (req, res) => {
    try {
        const db = getDatabase();
        
        const transactions = await db.collection('mpesa_transactions')
            .find({})
            .sort({ created_at: -1 })
            .limit(50)
            .toArray();
        
        res.json({ success: true, transactions });
    } catch (error) {
        console.error('Transactions error:', error);
        res.status(500).json({ success: false, message: 'Error loading transactions' });
    }
};

// Get patients
const getPatients = async (req, res) => {
    try {
        const db = getDatabase();
        
        const patients = await db.collection('users')
            .find({ role: 'patient' })
            .project({ password_hash: 0 }) // Exclude password hash
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, patients });
    } catch (error) {
        console.error('Patients error:', error);
        res.status(500).json({ success: false, message: 'Error loading patients' });
    }
};

module.exports = {
    getStats,
    getTransactions,
    getPatients
};
