const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Admission = require('../models/Admission');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');

// Get patient medical records
router.get('/patient', authenticate, authorize('patient'), catchAsync(async (req, res) => {
  const patientId = req.user.id;
  
  try {
    // Get patient's appointments
    const appointments = await Appointment.find({ patientId })
      .populate('providerId', 'firstName lastName specialization')
      .sort({ date: -1 })
      .limit(50);

    // Get patient's admissions
    const admissions = await Admission.find({ patientId })
      .populate('admittingDoctorId', 'firstName lastName')
      .sort({ admissionDate: -1 })
      .limit(20);

    // Get patient's discharges
    const discharges = await Admission.find({ 
      patientId, 
      status: 'discharged' 
    })
      .populate('admittingDoctorId', 'firstName lastName')
      .sort({ dischargeDate: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        appointments: appointments || [],
        admissions: admissions || [],
        discharges: discharges || []
      }
    });
  } catch (error) {
    console.error('Error fetching medical records:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching medical records'
    });
  }
}));

// Get patient medical records for providers/admins
router.get('/patient/:patientId', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { patientId } = req.params;
  
  try {
    // Get patient's appointments
    const appointments = await Appointment.find({ patientId })
      .populate('providerId', 'firstName lastName specialization')
      .sort({ date: -1 })
      .limit(50);

    // Get patient's admissions
    const admissions = await Admission.find({ patientId })
      .populate('admittingDoctorId', 'firstName lastName')
      .sort({ admissionDate: -1 })
      .limit(20);

    // Get patient's discharges
    const discharges = await Admission.find({ 
      patientId, 
      status: 'discharged' 
    })
      .populate('admittingDoctorId', 'firstName lastName')
      .sort({ dischargeDate: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        appointments: appointments || [],
        admissions: admissions || [],
        discharges: discharges || []
      }
    });
  } catch (error) {
    console.error('Error fetching medical records:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching medical records'
    });
  }
}));

module.exports = router;
