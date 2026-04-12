const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path || error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Common validation rules
const validationRules = {
  // User validations
  userRegistration: [
    body('firstName')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('First name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]+$/)
      .withMessage('First name can only contain letters and spaces'),
    
    body('lastName')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Last name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]+$/)
      .withMessage('Last name can only contain letters and spaces'),
    
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .normalizeEmail(),
    
    body('phone')
      .matches(/^(\+254|0)?[17]\d{8}$/)
      .withMessage('Please provide a valid Kenyan phone number'),
    
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    
    body('role')
      .optional()
      .isIn(['patient', 'provider', 'admin'])
      .withMessage('Role must be either patient, provider, or admin')
  ],

  userLogin: [
    body('email')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .normalizeEmail(),
    
    body('password')
      .notEmpty()
      .withMessage('Password is required')
  ],

  userUpdate: [
    body('firstName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('First name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]+$/)
      .withMessage('First name can only contain letters and spaces'),
    
    body('lastName')
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Last name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z\s]+$/)
      .withMessage('Last name can only contain letters and spaces'),
    
    body('phone')
      .optional()
      .matches(/^(\+254|0)?[17]\d{8}$/)
      .withMessage('Please provide a valid Kenyan phone number')
  ],

  // Appointment validations
  createAppointment: [
    body('providerId')
      .optional()
      .isMongoId()
      .withMessage('Invalid provider ID'),
    
    body('date')
      .isISO8601()
      .withMessage('Please provide a valid date')
      .custom((value) => {
        const date = new Date(value);
        if (date <= new Date()) {
          throw new Error('Appointment date must be in the future');
        }
        return true;
      }),
    
    body('time')
      .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
      .withMessage('Please provide a valid time in HH:MM format'),
    
    body('type')
      .isIn(['prenatal', 'postnatal', 'emergency', 'consultation', 'followup', 'Maternity Admission', 'Emergency Admission'])
      .withMessage('Invalid appointment type'),
    
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Priority must be low, medium, high, or urgent'),
    
    body('symptoms')
      .optional()
      .isArray()
      .withMessage('Symptoms must be an array'),
    
    body('symptoms.*')
      .optional()
      .isLength({ max: 100 })
      .withMessage('Each symptom cannot exceed 100 characters'),
    
    body('notes')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters')
  ],

  updateAppointment: [
    param('id')
      .isMongoId()
      .withMessage('Invalid appointment ID'),
    
    body('status')
      .optional()
      .isIn(['pending', 'confirmed', 'checked-in', 'in-progress', 'completed', 'cancelled', 'no-show'])
      .withMessage('Invalid appointment status'),
    
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Priority must be low, medium, high, or urgent'),
    
    body('notes')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters')
  ],

  // Payment validations
  initiatePayment: [
    body('amount')
      .isFloat({ min: 1, max: 150000 })
      .withMessage('Amount must be between 1 and 150,000 KES'),
    
    body('phoneNumber')
      .matches(/^(\+254|0)?[17]\d{8}$/)
      .withMessage('Please provide a valid Kenyan phone number'),
    
    body('appointmentId')
      .isMongoId()
      .withMessage('Invalid appointment ID'),
    
    body('description')
      .optional()
      .isLength({ max: 200 })
      .withMessage('Description cannot exceed 200 characters')
  ],

  // Admission validations
  createAdmission: [
    param('appointmentId')
      .isMongoId()
      .withMessage('Invalid appointment ID'),
    
    body('ward')
      .optional()
      .isLength({ min: 2, max: 50 })
      .withMessage('Ward name must be between 2 and 50 characters'),
    
    body('bedNumber')
      .optional()
      .isLength({ min: 1, max: 20 })
      .withMessage('Bed number must be between 1 and 20 characters'),
    
    body('diagnosis.primary')
      .optional()
      .isLength({ min: 3, max: 500 })
      .withMessage('Primary diagnosis must be between 3 and 500 characters'),
    
    body('admissionType')
      .optional()
      .isIn(['emergency', 'planned', 'transfer'])
      .withMessage('Admission type must be emergency, planned, or transfer')
  ],

  // Discharge validations
  dischargePatient: [
    param('id')
      .isMongoId()
      .withMessage('Invalid admission ID'),
    
    body('dischargeReason')
      .isLength({ min: 3, max: 500 })
      .withMessage('Discharge reason must be between 3 and 500 characters'),
    
    body('dischargeDate')
      .isISO8601()
      .withMessage('Please provide a valid discharge date'),
    
    body('dischargeType')
      .isIn(['routine', 'against_medical_advice', 'transfer', 'death'])
      .withMessage('Discharge type must be routine, against medical advice, transfer, or death'),
    
    body('babyDetails')
      .optional()
      .isObject()
      .withMessage('Baby details must be an object'),
    
    body('babyDetails.weight')
      .optional()
      .isFloat({ min: 0.5, max: 5.0 })
      .withMessage('Baby weight must be between 0.5 and 5.0 kg'),
    
    body('babyDetails.gender')
      .optional()
      .isIn(['male', 'female'])
      .withMessage('Baby gender must be male or female')
  ],

  // Pagination validations
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
  ],

  // ID parameter validation
  mongoId: [
    param('id')
      .isMongoId()
      .withMessage('Invalid ID format')
  ]
};

module.exports = {
  handleValidationErrors,
  validationRules
};
