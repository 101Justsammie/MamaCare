const express = require('express');
const router = express.Router();
const Admission = require('../models/Admission');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { validationRules, handleValidationErrors } = require('../middleware/validation');

// Discharge patient (Provider/Admin only)
router.post('/:id/discharge', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { 
    dischargeReason, 
    dischargeDate, 
    finalDiagnosis, 
    treatmentSummary, 
    doctorNotes,
    followUpRequired,
    followUpDate,
    followUpInstructions,
    babyDetails 
  } = req.body;

  const admission = await Admission.findById(req.params.id);
  
  if (!admission) {
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  // Role-based access control
  if (req.user.role === 'provider') {
    if (admission.admittingDoctorId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only discharge patients you are responsible for.'
      });
    }
  }

  // Validate admission status
  if (admission.status !== 'ADMITTED') {
    return res.status(400).json({
      success: false,
      message: 'Only admitted patients can be discharged'
    });
  }

  // Validate required fields
  if (!dischargeReason || !finalDiagnosis || !treatmentSummary) {
    return res.status(400).json({
      success: false,
      message: 'Discharge reason, final diagnosis, and treatment summary are required'
    });
  }

  // Update admission with discharge information
  admission.status = 'DISCHARGED';
  admission.dischargeDate = dischargeDate ? new Date(dischargeDate) : new Date();
  admission.dischargeReason = dischargeReason;
  admission.finalDiagnosis = finalDiagnosis;
  admission.treatmentSummary = treatmentSummary;
  admission.doctorNotes = doctorNotes;
  admission.followUpRequired = followUpRequired;
  admission.followUpDate = followUpDate ? new Date(followUpDate) : null;
  admission.followUpInstructions = followUpInstructions;
  admission.dischargedBy = req.user.id;
  
  if (babyDetails) {
    admission.babyDetails = babyDetails;
  }

  await admission.save();

  res.status(200).json({
    success: true,
    message: 'Patient discharged successfully',
    data: { admission }
  });
}));

// Get discharge summary (Role-based access)
router.get('/:id/summary', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res) => {
  const admission = await Admission.findById(req.params.id)
    .populate('patientId', 'firstName lastName email phone')
    .populate('admittingDoctorId', 'firstName lastName specialization')
    .populate('dischargedBy', 'firstName lastName');

  if (!admission) {
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  // Role-based access control
  if (req.user.role === 'patient') {
    // Patients can only view their own discharge summaries
    if (admission.patientId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own discharge summary.'
      });
    }
  } else if (req.user.role === 'provider') {
    // Providers can only view discharge summaries for patients they're responsible for
    if (admission.admittingDoctorId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view discharge summaries for patients you are responsible for.'
      });
    }
  }
  // Admins can view all discharge summaries

  if (admission.status !== 'DISCHARGED') {
    return res.status(400).json({
      success: false,
      message: 'Patient has not been discharged yet'
    });
  }

  res.status(200).json({
    success: true,
    data: { admission }
  });
}));

// Get all discharged patients (Provider/Admin only)
router.get('/', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { page = 1, limit = 10, search } = req.query;
  
  let filter = { status: 'DISCHARGED' };

  // Role-based filtering
  if (req.user.role === 'provider') {
    filter.admittingDoctorId = req.user.id;
  }

  // Search functionality
  if (search) {
    const patients = await Admission.find(filter)
      .populate('patientId', 'firstName lastName')
      .populate('admittingDoctorId', 'firstName lastName');
    
    const filteredPatients = patients.filter(admission => {
      const patientName = `${admission.patientId?.firstName || ''} ${admission.patientId?.lastName || ''}`.toLowerCase();
      const admissionNumber = admission.admissionNumber.toLowerCase();
      return patientName.includes(search.toLowerCase()) || admissionNumber.includes(search.toLowerCase());
    });

    return res.status(200).json({
      success: true,
      data: {
        admissions: filteredPatients,
        pagination: {
          current: 1,
          pages: 1,
          total: filteredPatients.length
        }
      }
    });
  }

  const admissions = await Admission.find(filter)
    .populate('patientId', 'firstName lastName email phone')
    .populate('admittingDoctorId', 'firstName lastName')
    .populate('dischargedBy', 'firstName lastName')
    .sort({ dischargeDate: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Admission.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      admissions,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get patient discharge summaries (Patient endpoint)
router.get('/patient', authenticate, authorize('patient'), catchAsync(async (req, res) => {
  const admissions = await Admission.find({ 
    patientId: req.user.id, 
    status: 'DISCHARGED' 
  })
    .populate('patientId', 'firstName lastName email phone')
    .populate('admittingDoctorId', 'firstName lastName specialization')
    .populate('dischargedBy', 'firstName lastName')
    .sort({ dischargeDate: -1 });

  res.status(200).json({
    success: true,
    data: admissions
  });
}));

// Update discharge information (Provider/Admin only)
router.patch('/:id/update', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const admission = await Admission.findById(req.params.id);

  if (!admission) {
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  // Role-based access control
  if (req.user.role === 'provider') {
    if (admission.admittingDoctorId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update discharge information for patients you are responsible for.'
      });
    }
  }

  if (admission.status !== 'DISCHARGED') {
    return res.status(400).json({
      success: false,
      message: 'Only discharged patients can have discharge information updated'
    });
  }

  // Prevent changing status back from discharged
  const { status, ...updateData } = req.body;
  
  const updatedAdmission = await Admission.findByIdAndUpdate(
    req.params.id, 
    updateData, 
    {
      new: true,
      runValidators: true
    }
  );

  res.status(200).json({
    success: true,
    message: 'Discharge information updated successfully',
    data: { admission: updatedAdmission }
  });
}));

// Get discharge statistics (Provider/Admin only)
router.get('/stats/overview', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  let filter = {};
  
  // Role-based filtering
  if (req.user.role === 'provider') {
    filter.admittingDoctorId = req.user.id;
  }

  const [
    totalDischarged,
    thisMonth,
    lastMonth,
    averageStay
  ] = await Promise.all([
    Admission.countDocuments({ ...filter, status: 'DISCHARGED' }),
    Admission.countDocuments({ 
      ...filter, 
      status: 'DISCHARGED',
      dischargeDate: { 
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) 
      }
    }),
    Admission.countDocuments({ 
      ...filter, 
      status: 'DISCHARGED',
      dischargeDate: { 
        $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1),
        $lt: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      }
    }),
    // Calculate average stay duration
    Admission.aggregate([
      { $match: { ...filter, status: 'DISCHARGED' } },
      {
        $project: {
          stayDuration: {
            $divide: [
              { $subtract: ['$dischargeDate', '$admissionDate'] },
              1000 * 60 * 60 * 24 // Convert milliseconds to days
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          averageStay: { $avg: '$stayDuration' }
        }
      }
    ])
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalDischarged,
      thisMonth,
      lastMonth,
      averageStay: averageStay.length > 0 ? Math.round(averageStay[0].averageStay * 10) / 10 : 0
    }
  });
}));

module.exports = router;
