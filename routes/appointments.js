const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Payment = require('../models/Payment');
const { authenticate, authorize, checkOwnership } = require('../middleware/auth');
const { catchAsync, AppError } = require('../middleware/errorHandler');
const { validationRules, handleValidationErrors } = require('../middleware/validation');
const { errorResponses } = require('../utils/errorResponse');
const { logAppointmentEvent, logUserAction } = require('../utils/logger');
const moment = require('moment');

// Get available appointment slots for a provider
router.get('/available-slots/:providerId/:date', authenticate, catchAsync(async (req, res) => {
  const { providerId, date } = req.params;

  // Validate date
  const appointmentDate = moment(date, 'YYYY-MM-DD');
  if (!appointmentDate.isValid() || appointmentDate.isBefore(moment(), 'day')) {
    return errorResponses.badRequest(res, 'Invalid date. Date must be in the future and in YYYY-MM-DD format');
  }

  // Check if provider exists and is active
  const provider = await User.findOne({ _id: providerId, role: 'provider', isActive: true });
  
  if (!provider) {
    return errorResponses.notFound(res, 'Provider not found or inactive');
  }

  // Get available slots
  const availableSlots = await Appointment.getAvailableSlots(providerId, appointmentDate.toDate());

  res.status(200).json({
    success: true,
    data: {
      provider: {
        id: provider ? provider._id : null,
        name: provider ? provider.fullName : 'Unassigned',
        specialization: provider ? provider.specialization : 'Not specified',
        department: provider ? provider.department : 'Not assigned'
      },
      date: date,
      availableSlots
    }
  });
}));

// Create new appointment (for patients booking themselves)
router.post('/', authenticate, catchAsync(async (req, res, next) => {
  const {
    providerId,
    date,
    time,
    type,
    priority,
    symptoms,
    notes
  } = req.body;

  // Validate required fields
  if (!date || !time || !type) {
    return next(new AppError('Date, time, and type are required', 400));
  }

  // Validate date and time
  const appointmentDateTime = moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
  if (!appointmentDateTime.isValid() || appointmentDateTime.isBefore(moment())) {
    return next(new AppError('Appointment date and time must be in the future', 400));
  }

  let provider = null;
  
  // If providerId is provided, validate it
  if (providerId && providerId !== 'default-provider') {
    provider = await User.findOne({ _id: providerId, role: 'provider', isActive: true });
    
    if (!provider) {
      return next(new AppError('Provider not found or inactive', 404));
    }

    // Check for time conflicts
    const conflictingAppointment = await Appointment.findOne({
      providerId,
      date: new Date(date),
      time,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (conflictingAppointment) {
      return next(new AppError('This time slot is already booked', 400));
    }
  } else {
    // For patient bookings without specific provider, create appointment without provider
    // Provider will be assigned later by admin
    console.log('Creating patient booking without specific provider');
    provider = null; // No provider assigned yet
  }

  // Determine consultation fee based on appointment type
  const consultationFees = {
    'Maternity Admission': 500,
    'Emergency Admission': 1000,
    'Prenatal Checkup': 1500,
    'Postnatal Checkup': 1200,
    'Emergency': 3000,
    'Consultation': 2000,
    'Followup': 1000
  };

  const consultationFee = consultationFees[type] || 500;

  // Create appointment
  const appointment = new Appointment({
    patientId: req.user.id,
    providerId: provider ? provider._id : null, // Use provider ID if available, otherwise null
    date: new Date(date),
    time,
    type,
    priority: priority || 'medium',
    symptoms: symptoms || [],
    notes: notes || '',
    consultationFee
  });

  await appointment.save();

  logAppointmentEvent('APPOINTMENT_CREATED', {
    appointmentId: appointment._id,
    patientId: req.user.id,
    providerId,
    date,
    time,
    type
  });

  // Log appointment creation (notifications disabled)
  logUserAction(providerId, 'NEW_APPOINTMENT_NOTIFICATION', {
    appointmentId: appointment._id,
    patientName: req.user.fullName,
    appointmentDate: appointment.appointmentDate
  });

  res.status(201).json({
    success: true,
    message: 'Appointment created successfully. Please complete payment to confirm.',
    data: {
      appointment: {
        id: appointment._id,
        date: appointment.formattedDate,
        time: appointment.formattedTime,
        type: appointment.type,
        priority: appointment.priority,
        consultationFee: appointment.consultationFee,
        status: appointment.status,
        provider: {
          id: provider ? provider._id : null,
          name: provider ? provider.fullName : 'Unassigned',
          specialization: provider ? provider.specialization : 'Not specified'
        }
      }
    }
  });
}));

// Book appointment on behalf of patient (for doctors)
router.post('/book-for-patient', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res, next) => {
  const {
    patientId,
    providerId,
    date,
    time,
    type,
    priority,
    symptoms,
    notes
  } = req.body;

  // Validate required fields
  if (!patientId || !providerId || !date || !time || !type) {
    return next(new AppError('Patient, provider, date, time, and type are required', 400));
  }

  // Validate date and time
  const appointmentDateTime = moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
  if (!appointmentDateTime.isValid() || appointmentDateTime.isBefore(moment())) {
    return next(new AppError('Appointment date and time must be in the future', 400));
  }

  // Check if patient exists
  const patient = await User.findOne({ _id: patientId, role: 'patient', isActive: true });
  
  if (!patient) {
    return next(new AppError('Patient not found or inactive', 404));
  }

  // Check if provider exists and is active
  const provider = await User.findOne({ _id: providerId, role: 'provider', isActive: true });
  
  if (!provider) {
    return next(new AppError('Provider not found or inactive', 404));
  }

  // Check for time conflicts
  const conflictingAppointment = await Appointment.findOne({
    providerId,
    date: new Date(date),
    time,
    status: { $in: ['pending', 'confirmed'] }
  });

  if (conflictingAppointment) {
    return next(new AppError('This time slot is already booked', 400));
  }

  // Determine consultation fee based on appointment type
  const consultationFees = {
    prenatal: 1500,
    postnatal: 1200,
    emergency: 3000,
    consultation: 2000,
    followup: 1000
  };

  const consultationFee = consultationFees[type] || 1500;

  // Create appointment
  const appointment = new Appointment({
    patientId,
    providerId,
    date: new Date(date),
    time,
    type,
    priority: priority || 'medium',
    symptoms: symptoms || [],
    notes: notes || '',
    consultationFee,
    bookedBy: req.user.id // Track who booked the appointment
  });

  await appointment.save();

  logAppointmentEvent('APPOINTMENT_BOOKED_BY_DOCTOR', {
    appointmentId: appointment._id,
    patientId,
    providerId,
    bookedBy: req.user.id,
    date,
    time,
    type
  });

  res.status(201).json({
    success: true,
    message: 'Appointment booked successfully for patient.',
    data: {
      appointment: {
        id: appointment._id,
        date: appointment.formattedDate,
        time: appointment.formattedTime,
        type: appointment.type,
        priority: appointment.priority,
        consultationFee: appointment.consultationFee,
        status: appointment.status,
        patient: {
          id: patient._id,
          name: patient.fullName
        },
        provider: {
          id: provider ? provider._id : null,
          name: provider ? provider.fullName : 'Unassigned'
        }
      }
    }
  });
}));

// Get user's appointments
router.get('/my-appointments', authenticate, catchAsync(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  
  const filter = { patientId: req.user.id };
  if (status) {
    filter.status = status;
  }

  const appointments = await Appointment.find(filter)
    .populate({
      path: 'providerId',
      select: 'firstName lastName specialization department',
      model: 'User',
      match: { isActive: true }
    })
    .populate('paymentId', 'transactionId amount status')
    .sort({ date: -1, time: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Appointment.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: appointments,
    pagination: {
      current: page,
      pages: Math.ceil(total / limit),
      total
    }
  });
}));

// Get provider's appointments
router.get('/provider-appointments', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { status, date, page = 1, limit = 10 } = req.query;
  
  let filter = {};
  
  if (req.user.role === 'provider') {
    filter.providerId = req.user.id;
  } else if (req.user.role === 'admin') {
    // Admin can see all appointments
  }

  if (status) {
    filter.status = status;
  }

  if (date) {
    filter.date = {
      $gte: new Date(date),
      $lt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000)
    };
  }

  const appointments = await Appointment.find(filter)
    .populate('patientId', 'firstName lastName email phone dateOfBirth')
    .populate('paymentId', 'transactionId amount status')
    .sort({ date: -1, time: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Appointment.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      appointments,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get appointment details
router.get('/:id', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const appointment = await Appointment.findById(id)
    .populate('patientId', 'firstName lastName email phone dateOfBirth')
    .populate('providerId', 'firstName lastName specialization department')
    .populate('paymentId', 'transactionId amount status mpesa');

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  // Check authorization
  if (req.user.role === 'patient' && appointment.patientId._id.toString() !== req.user.id) {
    return next(new AppError('You can only view your own appointments', 403));
  }

  if (req.user.role === 'provider' && appointment.providerId._id.toString() !== req.user.id) {
    return next(new AppError('You can only view your assigned appointments', 403));
  }

  res.status(200).json({
    success: true,
    data: { appointment }
  });
}));

// Update appointment
router.patch('/:id', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { notes, symptoms, priority } = req.body;

  const appointment = await Appointment.findById(id);

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  // Check authorization
  if (req.user.role === 'patient' && appointment.patientId.toString() !== req.user.id) {
    return next(new AppError('You can only update your own appointments', 403));
  }

  if (req.user.role === 'provider' && appointment.providerId.toString() !== req.user.id) {
    return next(new AppError('You can only update your assigned appointments', 403));
  }

  // Only allow certain fields to be updated
  const allowedUpdates = ['notes', 'symptoms', 'priority'];
  const updateData = {};

  Object.keys(req.body).forEach(key => {
    if (allowedUpdates.includes(key)) {
      updateData[key] = req.body[key];
    }
  });

  // Don't allow updates if appointment is completed or cancelled
  if (['completed', 'cancelled'].includes(appointment.status)) {
    return next(new AppError('Cannot update completed or cancelled appointments', 400));
  }

  const updatedAppointment = await Appointment.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true
  }).populate('providerId', 'firstName lastName specialization')
   .populate('patientId', 'firstName lastName email');

  logAppointmentEvent('APPOINTMENT_UPDATED', {
    appointmentId: id,
    updatedFields: Object.keys(updateData),
    updatedBy: req.user.id
  });

  res.status(200).json({
    success: true,
    message: 'Appointment updated successfully',
    data: { appointment: updatedAppointment }
  });
}));

// Cancel appointment
router.patch('/:id/cancel', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { cancellationReason } = req.body;

  const appointment = await Appointment.findById(id).populate('paymentId');

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  // Check authorization
  if (req.user.role === 'patient' && appointment.patientId.toString() !== req.user.id) {
    return next(new AppError('You can only cancel your own appointments', 403));
  }

  if (req.user.role === 'provider' && appointment.providerId.toString() !== req.user.id) {
    return next(new AppError('You can only cancel your assigned appointments', 403));
  }

  // Don't allow cancellation if appointment is already completed or cancelled
  if (['completed', 'cancelled'].includes(appointment.status)) {
    return next(new AppError('Cannot cancel completed or already cancelled appointments', 400));
  }

  // Update appointment
  appointment.status = 'cancelled';
  appointment.cancellationReason = cancellationReason || 'Cancelled by user';
  appointment.cancelledBy = req.user.id;

  await appointment.save();

  // Handle refund if payment was made
  if (appointment.paymentId && appointment.paymentId.status === 'completed') {
    appointment.paymentId.status = 'refunded';
    appointment.paymentId.refundAmount = appointment.paymentId.amount;
    appointment.paymentId.refundReason = 'Appointment cancelled';
    appointment.paymentId.refundedAt = new Date();
    await appointment.paymentId.save();
  }

  logAppointmentEvent('APPOINTMENT_CANCELLED', {
    appointmentId: id,
    cancelledBy: req.user.id,
    cancellationReason
  });

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully',
    data: { appointment }
  });
}));

// Confirm appointment (provider only)
router.patch('/:id/confirm', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider'), catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const appointment = await Appointment.findById(id);

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  if (appointment.providerId.toString() !== req.user.id) {
    return next(new AppError('You can only confirm your assigned appointments', 403));
  }

  if (appointment.status !== 'pending') {
    return next(new AppError('Only pending appointments can be confirmed', 400));
  }

  if (appointment.paymentStatus !== 'paid') {
    return next(new AppError('Appointment must be paid before confirmation', 400));
  }

  appointment.status = 'confirmed';
  await appointment.save();

  logAppointmentEvent('APPOINTMENT_CONFIRMED', {
    appointmentId: id,
    confirmedBy: req.user.id
  });

  res.status(200).json({
    success: true,
    message: 'Appointment confirmed successfully',
    data: { appointment }
  });
}));

// Complete appointment (provider only)
router.patch('/:id/complete', validationRules.mongoId, handleValidationErrors, authenticate, authorize('provider'), catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const {
    vitals,
    diagnosis,
    prescription,
    followUpRequired,
    followUpDate,
    notes
  } = req.body;

  const appointment = await Appointment.findById(id);

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  if (appointment.providerId.toString() !== req.user.id) {
    return next(new AppError('You can only complete your assigned appointments', 403));
  }

  if (appointment.status !== 'confirmed') {
    return next(new AppError('Only confirmed appointments can be completed', 400));
  }

  // Update appointment with completion details
  appointment.status = 'completed';
  appointment.endTime = new Date();
  
  if (vitals) appointment.vitals = vitals;
  if (diagnosis) appointment.diagnosis = diagnosis;
  if (prescription) appointment.prescription = prescription;
  if (notes) appointment.notes = notes;
  
  appointment.followUpRequired = followUpRequired || false;
  if (followUpDate) appointment.followUpDate = new Date(followUpDate);

  await appointment.save();

  logAppointmentEvent('APPOINTMENT_COMPLETED', {
    appointmentId: id,
    completedBy: req.user.id,
    diagnosis: diagnosis
  });

  res.status(200).json({
    success: true,
    message: 'Appointment completed successfully',
    data: { appointment }
  });
}));

// Check-in to appointment (patient only)
router.patch('/:id/checkin', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const appointment = await Appointment.findById(id);

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return next(new AppError('You can only check in to your own appointments', 403));
  }

  if (appointment.status !== 'confirmed') {
    return next(new AppError('Only confirmed appointments can be checked in', 400));
  }

  // Check if it's within reasonable time (30 minutes before to 15 minutes after)
  const appointmentTime = moment(appointment.appointmentDateTime);
  const now = moment();
  const timeDiff = Math.abs(now.diff(appointmentTime, 'minutes'));

  if (timeDiff > 30) {
    return next(new AppError('Check-in is only allowed 30 minutes before to 15 minutes after appointment time', 400));
  }

  appointment.checkInTime = new Date();
  appointment.startTime = new Date();
  await appointment.save();

  logAppointmentEvent('APPOINTMENT_CHECKED_IN', {
    appointmentId: id,
    checkedInBy: req.user.id
  });

  res.status(200).json({
    success: true,
    message: 'Checked in successfully',
    data: { appointment }
  });
}));

// Add review to completed appointment (patient only)
router.patch('/:id/review', validationRules.mongoId, handleValidationErrors, authenticate, catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { rating, review } = req.body;

  const appointment = await Appointment.findById(id);

  if (!appointment) {
    return next(new AppError('Appointment not found', 404));
  }

  if (appointment.patientId.toString() !== req.user.id) {
    return next(new AppError('You can only review your own appointments', 403));
  }

  if (appointment.status !== 'completed') {
    return next(new AppError('Only completed appointments can be reviewed', 400));
  }

  if (appointment.rating) {
    return next(new AppError('Appointment has already been reviewed', 400));
  }

  // Validate rating
  if (!rating || rating < 1 || rating > 5) {
    return next(new AppError('Rating must be between 1 and 5', 400));
  }

  appointment.rating = rating;
  appointment.review = review || '';
  await appointment.save();

  logAppointmentEvent('APPOINTMENT_REVIEWED', {
    appointmentId: id,
    rating,
    reviewedBy: req.user.id
  });

  res.status(200).json({
    success: true,
    message: 'Review submitted successfully',
    data: { appointment }
  });
}));

// Register walk-in patient (Provider/Admin only)
router.post('/walk-in', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { 
    patientName, 
    phoneNumber, 
    notes, 
    bookingType = 'Walk-in',
    immediateAdmission = false 
  } = req.body;

  // Validate required fields
  if (!patientName || !phoneNumber) {
    return res.status(400).json({
      success: false,
      message: 'Patient name and phone number are required'
    });
  }

  // Check if patient already exists by phone number
  let patient = await User.findOne({ phoneNumber, role: 'patient' });
  
  if (!patient) {
    // Create new patient record
    patient = new User({
      name: patientName,
      phoneNumber,
      role: 'patient',
      isActive: true,
      registrationDate: new Date()
    });
    await patient.save();
  }

  // Create walk-in appointment
  const appointment = new Appointment({
    patientId: patient._id,
    providerId: req.user.id,
    date: new Date(),
    time: new Date().toTimeString().split(' ')[0].substring(0, 5),
    type: bookingType,
    status: 'confirmed',
    paymentStatus: immediateAdmission ? 'paid' : 'pending',
    notes: notes || '',
    isWalkIn: true,
    formattedDate: new Date().toLocaleDateString(),
    formattedTime: new Date().toTimeString().split(' ')[0].substring(0, 5)
  });

  await appointment.save();

  // If immediate admission, create admission record
  if (immediateAdmission) {
    const Admission = require('../models/Admission');
    const admission = new Admission({
      patientId: patient._id,
      appointmentId: appointment._id,
      admissionType: 'emergency',
      status: 'ADMITTED',
      admissionDate: new Date(),
      ward: 'maternity',
      bedNumber: 'TBD',
      diagnosis: {
        primary: 'Walk-in admission'
      }
    });
    await admission.save();
  }

  logAppointmentEvent('WALK_IN_REGISTERED', {
    appointmentId: appointment._id,
    patientId: patient._id,
    providerId: req.user.id,
    immediateAdmission
  });

  res.status(201).json({
    success: true,
    message: 'Walk-in patient registered successfully',
    data: {
      appointment: {
        id: appointment._id,
        patientName: patient.name,
        phoneNumber: patient.phoneNumber,
        date: appointment.formattedDate,
        time: appointment.formattedTime,
        type: bookingType,
        status: appointment.status,
        isWalkIn: true
      }
    }
  });
}));

// Get all appointments (Admin only)
router.get('/admin/appointments', authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const { type, date } = req.query;
  
  try {
    // Build query filter
    const filter = {};
    if (type && type !== 'All') {
      filter.type = type;
    }
    if (date) {
      filter.date = new Date(date);
    }
    
    // Get appointments with optional filtering
    const appointments = await Appointment.find(filter)
      .populate('patientId', 'firstName lastName')
      .populate('providerId', 'firstName lastName')
      .sort({ date: -1, time: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    console.error('Error fetching admin appointments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointments'
    });
  }
}));

module.exports = router;
