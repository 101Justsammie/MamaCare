const express = require('express');
const router = express.Router();
const Admission = require('../models/Admission');
const Appointment = require('../models/Appointment');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { validationRules, handleValidationErrors } = require('../middleware/validation');

// Create new admission (Provider/Admin only)
router.post('/', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const admissionData = {
    ...req.body,
    admittingDoctorId: req.user.id,
    status: 'PENDING_ADMISSION'
  };

  // Check if admission already exists for this appointment
  if (admissionData.appointmentId) {
    const existingAdmission = await Admission.findOne({ 
      appointmentId: admissionData.appointmentId 
    });
    
    if (existingAdmission) {
      return res.status(400).json({
        success: false,
        message: 'Admission already exists for this appointment'
      });
    }
  }

  const admission = new Admission(admissionData);
  await admission.save();

  // Update appointment status
  if (admissionData.appointmentId) {
    await Appointment.findByIdAndUpdate(admissionData.appointmentId, {
      status: 'admitted'
    });
  }

  res.status(201).json({
    success: true,
    message: 'Admission created successfully',
    data: { admission }
  });
}));

// Get admissions with pagination and filtering
router.get('/', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status, type, doctorId } = req.query;
  
  // Build filter
  const filter = {};
  
  if (status) {
    filter.status = status;
  }
  
  if (type) {
    filter.type = type;
  }
  
  // Role-based filtering
  if (req.user.role === 'provider') {
    filter.admittingDoctorId = req.user.id;
  }
  // Admins can see all admissions (no additional filter)

  if (type === 'Walk-in') {
    // For walk-ins, we need to join with appointments to get patient info
    const walkInAdmissions = await Admission.find({ 'appointment.isWalkIn': true })
      .populate({
        path: 'patientId',
        select: 'firstName lastName phoneNumber'
      })
      .populate({
        path: 'appointmentId',
        select: 'date time type isWalkIn'
      });
    
    // Extract appointment IDs from walk-in admissions
    const walkInAppointmentIds = walkInAdmissions.map(admission => admission.appointmentId?._id);
    
    // Find corresponding appointments
    const walkInAppointments = await Appointment.find({ 
      '_id': { $in: walkInAppointmentIds }
    });
    
    // Combine walk-in admissions with their appointments
    const combinedWalkIns = walkInAdmissions.map(admission => {
      const appointment = walkInAppointments.find(apt => apt._id.toString() === admission.appointmentId?.toString());
      return {
        ...admission.toObject(),
        patientId: appointment?.patientId,
        appointmentDate: appointment?.date,
        appointmentTime: appointment?.time,
        appointmentType: appointment?.type,
        isWalkIn: true
      };
    });
    
    // Filter regular admissions (non-walk-ins)
    const regularFilter = { ...filter, 'appointment.isWalkIn': { $ne: true } };
    const regularAdmissions = await Admission.find(regularFilter)
      .populate({
        path: 'patientId',
        select: 'firstName lastName phoneNumber'
      })
      .populate({
        path: 'appointmentId',
        select: 'date time type'
      });
    
    // Combine both types
    const allAdmissions = [...combinedWalkIns, ...regularAdmissions];
    
    // Apply pagination to combined results
    const total = allAdmissions.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedAdmissions = allAdmissions.slice(startIndex, endIndex);
    
    res.status(200).json({
      success: true,
      data: paginatedAdmissions,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        hasNext: endIndex < total
      }
    });
  } else {
    // Regular admission filtering (non-walk-ins)
    const admissions = await Admission.find(filter)
      .populate({
        path: 'patientId',
        select: 'firstName lastName phoneNumber'
      })
      .populate({
        path: 'appointmentId',
        select: 'date time type'
      })
      .sort({ admissionDate: -1 });
    
    // Apply pagination
    const total = admissions.length;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedAdmissions = admissions.slice(startIndex, endIndex);
    
    res.status(200).json({
      success: true,
      data: paginatedAdmissions,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        hasNext: endIndex < total
      }
    });
  }

  // Calculate statistics for providers/admins
  let stats = null;
  if (['provider', 'admin'].includes(req.user.role)) {
    const [pending, admitted, discharged, occupiedBeds] = await Promise.all([
      Admission.countDocuments({ status: 'PENDING_ADMISSION' }),
      Admission.countDocuments({ status: 'ADMITTED' }),
      Admission.countDocuments({ status: 'DISCHARGED' }),
      Admission.countDocuments({ status: 'ADMITTED' })
    ]);

    stats = {
      pending,
      admitted,
      discharged,
      occupiedBeds
    };
  }

  res.status(200).json({
    success: true,
    data: {
      admissions: paginatedAdmissions,
      stats,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get patient admissions (Patient endpoint)
router.get('/patient', authenticate, authorize('patient'), catchAsync(async (req, res) => {
  const admissions = await Admission.find({ patientId: req.user.id })
    .populate('patientId', 'firstName lastName email phone')
    .populate('admittingDoctorId', 'firstName lastName specialization')
    .sort({ admissionDate: -1 });

  res.status(200).json({
    success: true,
    data: admissions
  });
}));

// Get admission details with role-based access
router.get('/:id', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res) => {
  const admission = await Admission.findById(req.params.id)
    .populate('patientId', 'firstName lastName email phone dateOfBirth')
    .populate('admittingDoctorId', 'firstName lastName specialization');

  if (!admission) {
    return res.status(404).json({
      success: false,
      message: 'Admission not found'
    });
  }

  // Role-based access control
  if (req.user.role === 'patient') {
    // Patients can only view their own admissions
    if (admission.patientId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own admissions.'
      });
    }
  } else if (req.user.role === 'provider') {
    // Providers can only view admissions they're responsible for
    if (admission.admittingDoctorId._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view admissions you are responsible for.'
      });
    }
  }
  // Admins can view all admissions

  res.status(200).json({
    success: true,
    data: { admission }
  });
}));

// Confirm admission (Provider/Admin only)
router.patch('/:id/confirm', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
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
        message: 'Access denied. You can only confirm admissions you are responsible for.'
      });
    }
  }

  if (admission.status !== 'PENDING_ADMISSION') {
    return res.status(400).json({
      success: false,
      message: 'Only pending admissions can be confirmed'
    });
  }

  admission.status = 'ADMITTED';
  admission.admissionDate = new Date();
  await admission.save();

  res.status(200).json({
    success: true,
    message: 'Admission confirmed successfully',
    data: { admission }
  });
}));

// Update admission (Provider/Admin only)
router.patch('/:id', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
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
        message: 'Access denied. You can only update admissions you are responsible for.'
      });
    }
  }

  // Prevent status changes through this endpoint (use specific endpoints)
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
    message: 'Admission updated successfully',
    data: { admission: updatedAdmission }
  });
}));

// Create admission from appointment (after payment - automatic)
router.post('/from-appointment/:appointmentId', authenticate, catchAsync(async (req, res) => {
  const appointmentId = req.params.appointmentId;
  
  // Verify appointment exists and belongs to user
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found'
    });
  }

  // Only patients can trigger admission creation from their appointment
  if (req.user.role !== 'patient') {
    return res.status(403).json({
      success: false,
      message: 'Only patients can create admission from appointment'
    });
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. You can only create admission from your own appointment.'
    });
  }

  const mongoose = require('mongoose');
  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();

    // Check if admission already exists
    const existingAdmission = await Admission.findOne({ appointmentId }).session(session);
    if (existingAdmission) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: 'Admission already exists for this appointment'
      });
    }

    // Check payment status
    if (appointment.paymentStatus !== 'paid') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: 'Payment required before admission can be created'
      });
    }

    // Create admission
    const admissionData = {
      patientId: appointment.patientId,
      appointmentId: appointment._id,
      admissionType: appointment.type === 'Emergency Admission' ? 'emergency' : 'planned',
      expectedDischargeDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      ward: 'maternity', // Default ward
      bedNumber: 'TBD', // To be assigned by provider
      diagnosis: {
        primary: appointment.type || 'Maternity care'
      },
      status: 'PENDING_ADMISSION'
    };

    const admission = new Admission(admissionData);
    await admission.save({ session });

    // Update appointment status
    await Appointment.findByIdAndUpdate(appointmentId, {
      status: 'admission_pending'
    }).session(session);

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: 'Admission created successfully from appointment',
      data: { admission }
    });
  } catch (error) {
    // Abort transaction on error
    await session.abortTransaction();
    session.endSession();
    
    return res.status(500).json({
      success: false,
      message: 'Failed to create admission',
      error: error.message
    });
  }
}));

module.exports = router;
