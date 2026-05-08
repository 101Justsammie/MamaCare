// Admin Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { getStats, getTransactions, getPatients } = require('../controllers/adminController');
const { getDatabase } = require('../config/database');

// Apply authentication and role-based middleware to all routes
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

// GET /api/admin/stats - Get admin statistics
router.get('/stats', getStats);

// GET /api/admin/transactions - Get transactions
router.get('/transactions', getTransactions);

// GET /api/admin/patients - Get patients
router.get('/patients', getPatients);

// GET /api/bed-management/constants - Get bed management constants
router.get('/bed-management/constants', (req, res) => {
    res.json({
        success: true,
        ward_types: [
            { id: 'general', name: 'General Ward' },
            { id: 'icu', name: 'ICU' },
            { id: 'maternity', name: 'Maternity' },
            { id: 'pediatric', name: 'Pediatric' },
            { id: 'surgical', name: 'Surgical' }
        ],
        bed_statuses: [
            { id: 'available', name: 'Available', color: 'success' },
            { id: 'occupied', name: 'Occupied', color: 'primary' },
            { id: 'cleaning', name: 'Cleaning', color: 'warning' },
            { id: 'maintenance', name: 'Maintenance', color: 'dark' },
            { id: 'isolation', name: 'Isolation', color: 'danger' }
        ]
    });
});

// GET /api/admin/doctors - Get all doctors
router.get('/doctors', async (req, res) => {
    try {
        const db = getDatabase();
        
        const doctors = await db.collection('users')
            .find({ 
                role: 'doctor',
                is_active: true 
            })
            .project({
                user_id: 1,
                full_name: 1,
                email: 1,
                phone: 1,
                specialization: 1,
                license_number: 1,
                role: 1,
                created_at: 1,
                updated_at: 1,
                is_active: 1
            })
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, doctors });
    } catch (error) {
        console.error('Get doctors error:', error);
        res.status(500).json({ success: false, message: 'Error loading doctors' });
    }
});

// GET /api/admin/dashboard - Get admin dashboard data
router.get('/dashboard', getStats);

// GET /api/admin/reports/summary - Get hospital summary report
router.get('/reports/summary', async (req, res) => {
    try {
        const db = getDatabase();
        const { start_date, end_date } = req.query;
        
        // Build date filter
        const dateFilter = {};
        if (start_date && end_date) {
            dateFilter.created_at = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        } else {
            // Default to last 30 days
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            dateFilter.created_at = { $gte: thirtyDaysAgo };
        }
        
        // Get statistics
        const [totalPatients, totalAppointments, totalAdmissions, totalRevenue] = await Promise.all([
            db.collection('users').countDocuments({ role: 'patient', ...dateFilter }),
            db.collection('appointments').countDocuments(dateFilter),
            db.collection('admissions').countDocuments(dateFilter),
            db.collection('mpesa_transactions').aggregate([
                { $match: { status: 'completed', ...dateFilter } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]).toArray()
        ]);
        
        const revenue = totalRevenue.length > 0 ? totalRevenue[0].total : 0;
        
        res.json({
            success: true,
            period: { start_date, end_date },
            total_patients: totalPatients,
            total_appointments: totalAppointments,
            total_admissions: totalAdmissions,
            total_revenue: revenue
        });
    } catch (error) {
        console.error('Summary report error:', error);
        res.status(500).json({ success: false, message: 'Error generating summary report' });
    }
});

// GET /api/admin/reports/financial - Get financial report
router.get('/reports/financial', async (req, res) => {
    try {
        const db = getDatabase();
        const { start_date, end_date } = req.query;
        
        const dateFilter = {};
        if (start_date && end_date) {
            dateFilter.created_at = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        } else {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            dateFilter.created_at = { $gte: thirtyDaysAgo };
        }
        
        // Get financial data
        const [transactions, dailyBreakdown] = await Promise.all([
            db.collection('mpesa_transactions').find(dateFilter).sort({ created_at: -1 }).toArray(),
            db.collection('mpesa_transactions').aggregate([
                { $match: { ...dateFilter, status: 'completed' } },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
                        date: { $first: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } } },
                        revenue: { $sum: '$amount' },
                        transactions: { $sum: 1 }
                    }
                },
                { $sort: { date: 1 } }
            ]).toArray()
        ]);
        
        const totalRevenue = transactions.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.amount, 0);
        const totalTransactions = transactions.length;
        const completedTransactions = transactions.filter(t => t.status === 'completed').length;
        const successRate = totalTransactions > 0 ? Math.round((completedTransactions / totalTransactions) * 100) : 0;
        const averageTransaction = completedTransactions > 0 ? Math.round(totalRevenue / completedTransactions) : 0;
        
        res.json({
            success: true,
            period: { start_date, end_date },
            total_revenue: totalRevenue,
            total_transactions: totalTransactions,
            success_rate: successRate,
            average_transaction: averageTransaction,
            daily_breakdown: dailyBreakdown
        });
    } catch (error) {
        console.error('Financial report error:', error);
        res.status(500).json({ success: false, message: 'Error generating financial report' });
    }
});

// GET /api/admin/reports/admissions - Get admissions report
router.get('/reports/admissions', async (req, res) => {
    try {
        const db = getDatabase();
        const { start_date, end_date } = req.query;
        
        const dateFilter = {};
        if (start_date && end_date) {
            dateFilter.admission_date = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        } else {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            dateFilter.admission_date = { $gte: thirtyDaysAgo };
        }
        
        // Get admissions data
        const [admissions, totalAdmissions, activeAdmissions, discharged] = await Promise.all([
            db.collection('admissions').aggregate([
                { $match: dateFilter },
                { $lookup: { from: 'users', localField: 'patient_id', foreignField: '_id', as: 'patient' } },
                { $lookup: { from: 'wards', localField: 'ward_id', foreignField: '_id', as: 'ward' } },
                { $unwind: '$patient' },
                { $unwind: { path: '$ward', preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        patient_id: '$patient._id',
                        patient_name: '$patient.full_name',
                        admission_date: '$admission_date',
                        ward_name: '$ward.name',
                        is_discharged: '$is_discharged',
                        discharge_date: '$discharge_date'
                    }
                },
                { $sort: { admission_date: -1 } }
            ]).toArray(),
            db.collection('admissions').countDocuments(dateFilter),
            db.collection('admissions').countDocuments({ ...dateFilter, is_discharged: false }),
            db.collection('admissions').countDocuments({ ...dateFilter, is_discharged: true })
        ]);
        
        // Calculate average stay
        const dischargedWithDates = admissions.filter(a => a.is_discharged && a.discharge_date);
        const averageStay = dischargedWithDates.length > 0 
            ? Math.round(dischargedWithDates.reduce((sum, a) => {
                const days = Math.ceil((new Date(a.discharge_date) - new Date(a.admission_date)) / (1000 * 60 * 60 * 24));
                return sum + days;
            }, 0) / dischargedWithDates.length)
            : 0;
        
        res.json({
            success: true,
            period: { start_date, end_date },
            total_admissions: totalAdmissions,
            active_admissions: activeAdmissions,
            discharged: discharged,
            average_stay: averageStay,
            admissions: admissions
        });
    } catch (error) {
        console.error('Admissions report error:', error);
        res.status(500).json({ success: false, message: 'Error generating admissions report' });
    }
});

// GET /api/admin/reports/appointments - Get appointments report
router.get('/reports/appointments', async (req, res) => {
    try {
        const db = getDatabase();
        const { start_date, end_date } = req.query;
        
        const dateFilter = {};
        if (start_date && end_date) {
            dateFilter.appointment_date = {
                $gte: new Date(start_date),
                $lte: new Date(end_date)
            };
        } else {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            dateFilter.appointment_date = { $gte: thirtyDaysAgo };
        }
        
        // Get appointments data
        const [appointments, dailyBreakdown] = await Promise.all([
            db.collection('appointments').find(dateFilter).sort({ appointment_date: -1 }).toArray(),
            db.collection('appointments').aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointment_date' } },
                        date: { $first: { $dateToString: { format: '%Y-%m-%d', date: '$appointment_date' } } },
                        total: { $sum: 1 },
                        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
                        cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } }
                    }
                },
                { $sort: { date: 1 } }
            ]).toArray()
        ]);
        
        const totalAppointments = appointments.length;
        const completed = appointments.filter(a => a.status === 'completed').length;
        const cancelled = appointments.filter(a => a.status === 'cancelled').length;
        const noShowRate = totalAppointments > 0 ? Math.round((cancelled / totalAppointments) * 100) : 0;
        
        res.json({
            success: true,
            period: { start_date, end_date },
            total_appointments: totalAppointments,
            completed: completed,
            cancelled: cancelled,
            no_show_rate: noShowRate,
            daily_breakdown: dailyBreakdown
        });
    } catch (error) {
        console.error('Appointments report error:', error);
        res.status(500).json({ success: false, message: 'Error generating appointments report' });
    }
});

// GET /api/admin/reports/beds - Get bed utilization report
router.get('/reports/beds', async (req, res) => {
    try {
        const db = getDatabase();
        
        const [totalBeds, occupiedBeds, cleaningBeds, maintenanceBeds] = await Promise.all([
            db.collection('beds').countDocuments(),
            db.collection('beds').countDocuments({ status: 'occupied' }),
            db.collection('beds').countDocuments({ status: 'cleaning' }),
            db.collection('beds').countDocuments({ status: 'maintenance' })
        ]);
        
        const availableBeds = totalBeds - (occupiedBeds + cleaningBeds + maintenanceBeds);
        const utilizationRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
        
        // Get ward breakdown
        const wardBreakdown = await db.collection('beds').aggregate([
            {
                $group: {
                    _id: '$ward',
                    total: { $sum: 1 },
                    occupied: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
                    available: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } }
                }
            },
            { $sort: { _id: 1 } }
        ]).toArray();
        
        res.json({
            success: true,
            total_beds: totalBeds,
            occupied_beds: occupiedBeds,
            available_beds: availableBeds,
            utilization_rate: utilizationRate,
            cleaning: cleaningBeds,
            maintenance: maintenanceBeds,
            ward_breakdown: wardBreakdown
        });
    } catch (error) {
        console.error('Bed report error:', error);
        res.status(500).json({ success: false, message: 'Error generating bed report' });
    }
});
router.post('/initialize-beds', async (req, res) => {
    try {
        const db = getDatabase();
        
        if (!db) {
            return res.status(500).json({ success: false, message: 'Database not available' });
        }
        
        // Clear existing beds
        await db.collection('beds').deleteMany({});
        
        // Create 4 wards with 6 beds each
        const wards = ['A', 'B', 'C', 'D'];
        const beds = [];
        
        wards.forEach(ward => {
            for (let i = 1; i <= 6; i++) {
                beds.push({
                    ward: ward,
                    bed_number: `${ward}${i}`,
                    status: 'available',
                    patient_id: null,
                    assigned_date: null,
                    created_at: new Date()
                });
            }
        });
        
        const result = await db.collection('beds').insertMany(beds);
        
        res.json({ 
            success: true, 
            message: 'Beds initialized successfully',
            total_beds: result.insertedCount,
            beds_per_ward: 6,
            wards: wards
        });
    } catch (error) {
        console.error('Bed initialization error:', error);
        res.status(500).json({ success: false, message: 'Failed to initialize beds' });
    }
});

// POST /api/admin/cleanup-db - Clean up database (temporary fix)
router.post('/cleanup-db', async (req, res) => {
    // Temporarily bypass authentication for this cleanup endpoint
    // Remove this in production
    try {
        const db = getDatabase();
        
        // Find users with null phone numbers
        const nullPhoneUsers = await db.collection('users').find({ phone: null }).toArray();
        
        if (nullPhoneUsers.length > 0) {
            // Update each user with a unique phone number
            const updates = nullPhoneUsers.map((user, index) => {
                const uniquePhone = `25470000000${String(index + 1).padStart(3, '0')}`;
                return db.collection('users').updateOne(
                    { _id: user._id },
                    { $set: { phone: uniquePhone } }
                );
            });
            
            await Promise.all(updates);
            
            res.json({ 
                success: true, 
                message: `Cleaned up ${nullPhoneUsers.length} users with null phone numbers` 
            });
        } else {
            res.json({ 
                success: true, 
                message: 'No users with null phone numbers found' 
            });
        }
    } catch (error) {
        console.error('Database cleanup error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Database cleanup failed: ' + error.message 
        });
    }
});

module.exports = router;
