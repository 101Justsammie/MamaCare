const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Payment = require('../models/Payment');
const Admission = require('../models/Admission');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

// Patient dashboard
router.get('/patient', authenticate, authorize('patient'), catchAsync(async (req, res) => {
  const userId = req.user.id;

  // Get patient stats
  const stats = await Promise.all([
    Appointment.countDocuments({ patientId: userId, status: { $in: ['pending', 'confirmed'] } }),
    Appointment.countDocuments({ patientId: userId, status: 'completed' }),
    Payment.aggregate([
      { $match: { patientId: userId, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    Appointment.findOne({ patientId: userId, status: 'confirmed' }).sort({ date: 1, time: 1 })
  ]);

  const upcomingAppointments = await Appointment.find({ 
    patientId: userId, 
    status: { $in: ['pending', 'confirmed'] },
    date: { $gte: new Date() }
  }).populate('providerId', 'firstName lastName specialization')
   .sort({ date: 1, time: 1 })
   .limit(5);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        upcomingAppointments: stats[0],
        completedAppointments: stats[1],
        totalPayments: stats[2][0]?.total || 0
      },
      nextAppointment: stats[3],
      appointments: upcomingAppointments
    }
  });
}));

// Provider dashboard
router.get('/provider', authenticate, authorize('provider'), catchAsync(async (req, res) => {
  const providerId = req.user.id;
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  // Get provider stats
  const stats = await Promise.all([
    Appointment.countDocuments({ 
      providerId, 
      date: { $gte: todayStart, $lt: todayEnd },
      status: { $in: ['pending', 'confirmed', 'completed'] }
    }),
    User.countDocuments({ role: 'patient', isActive: true }),
    Admission.countDocuments({ 
      admittingDoctorId: providerId,
      status: { $in: ['admitted', 'under_observation', 'stable'] }
    }),
    Payment.aggregate([
      { $match: { status: 'completed', completedAt: { $gte: new Date(today.getFullYear(), today.getMonth(), 1) } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    Appointment.countDocuments({ 
      providerId,
      isWalkIn: true,
      date: { $gte: todayStart, $lt: todayEnd }
    })
  ]);

  const todayAppointments = await Appointment.find({ 
    providerId, 
    date: { $gte: todayStart, $lt: todayEnd }
  }).populate('patientId', 'firstName lastName email phone')
   .sort({ time: 1 });

  const activeAdmissions = await Admission.find({ 
    admittingDoctorId: providerId,
    status: { $in: ['admitted', 'under_observation', 'stable'] }
  }).populate('patientId', 'firstName lastName')
   .sort({ admissionDate: -1 })
   .limit(5);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        todayAppointments: stats[0],
        totalPatients: stats[1],
        activeAdmissions: stats[2],
        monthlyRevenue: stats[3][0]?.total || 0,
        walkInsToday: stats[4]
      },
      appointments: todayAppointments,
      admissions: activeAdmissions
    }
  });
}));

// Admin dashboard
router.get('/admin', authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // Get system stats
  const stats = await Promise.all([
    User.countDocuments({ isActive: true }),
    Appointment.countDocuments({ date: { $gte: todayStart } }),
    Payment.aggregate([
      { $match: { status: 'completed', completedAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    Admission.countDocuments({ 
      status: { $in: ['admitted', 'under_observation', 'stable'] }
    }),
    Appointment.countDocuments({ isWalkIn: true, date: { $gte: todayStart } })
  ]);

  const recentAppointments = await Appointment.find({})
    .populate('patientId', 'firstName lastName')
    .populate('providerId', 'firstName lastName')
    .sort({ date: -1, time: -1 })
    .limit(10);

  const recentUsers = await User.find({ isActive: true })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('-password');

  const paymentStats = await Payment.getPaymentStats(monthStart, today);
  const dailyRevenue = await Payment.getDailyRevenue(30);
  
  // Get recent payments for admin dashboard
  const recentPayments = await Payment.find({})
    .populate('patientId', 'firstName lastName phoneNumber')
    .populate('appointmentId', 'type date time')
    .sort({ createdAt: -1 })
    .limit(10);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers: stats[0],
        todayAppointments: stats[1],
        totalRevenue: stats[2][0]?.total || 0,
        activeAdmissions: stats[3],
        walkInCases: stats[4]
      },
      appointments: recentAppointments,
      users: recentUsers,
      payments: recentPayments,
      paymentStats,
      dailyRevenue
    }
  });
}));

// Get system overview
router.get('/overview', authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const overview = await Promise.all([
    User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]),
    Appointment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Admission.aggregate([
      { $group: { _id: '$ward', count: { $sum: 1 } } }
    ]),
    Payment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ])
  ]);

  res.status(200).json({
    success: true,
    data: {
      usersByRole: overview[0],
      appointmentsByStatus: overview[1],
      admissionsByWard: overview[2],
      paymentsByStatus: overview[3]
    }
  });
}));

module.exports = router;
