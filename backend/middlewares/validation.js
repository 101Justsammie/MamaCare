// Input Validation Middleware
const { body, param, query, validationResult } = require('express-validator');

// Validation result handler
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// Common validation rules
const validateLogin = [
    body('identifier')
        .trim()
        .isLength({ min: 1 })
        .withMessage('Email, phone number, or ID number is required'),
    
    body('password')
        .isLength({ min: 1 })
        .withMessage('Password is required'),
    
    handleValidationErrors
];

const validatePatientRegistration = [
    body('full_name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters')
        .matches(/^[a-zA-Z\s]+$/)
        .withMessage('Full name can only contain letters and spaces'),
    
    body('id_number')
        .trim()
        .isLength({ min: 6, max: 20 })
        .withMessage('ID number must be between 6 and 20 characters')
        .matches(/^[0-9]+$/)
        .withMessage('ID number can only contain numbers'),
    
    body('phone_number')
        .trim()
        .matches(/^254[0-9]{9}$/)
        .withMessage('Phone number must be in format: 254XXXXXXXXX'),
    
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    
    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
    
    body('role')
        .isIn(['patient', 'doctor', 'admin'])
        .withMessage('Role must be patient, doctor, or admin'),
    
    handleValidationErrors
];

const validateAppointmentBooking = [
    body('patient_id')
        .notEmpty()
        .withMessage('Patient ID is required')
        .isMongoId()
        .withMessage('Invalid patient ID format'),
    
    body('doctor_id')
        .notEmpty()
        .withMessage('Doctor ID is required')
        .isMongoId()
        .withMessage('Invalid doctor ID format'),
    
    body('appointment_date')
        .notEmpty()
        .withMessage('Appointment date is required')
        .isISO8601()
        .withMessage('Invalid date format')
        .custom((value) => {
            const date = new Date(value);
            const now = new Date();
            if (date < now) {
                throw new Error('Appointment date cannot be in the past');
            }
            return true;
        }),
    
    body('appointment_time')
        .notEmpty()
        .withMessage('Appointment time is required')
        .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Time must be in HH:MM format'),
    
    body('service_type')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Service type must be between 2 and 50 characters'),
    
    handleValidationErrors
];

const validateAdmission = [
    body('patient_id')
        .notEmpty()
        .withMessage('Patient ID is required')
        .isMongoId()
        .withMessage('Invalid patient ID format'),
    
    body('ward_id')
        .notEmpty()
        .withMessage('Ward ID is required')
        .isMongoId()
        .withMessage('Invalid ward ID format'),
    
    body('bed_number')
        .notEmpty()
        .withMessage('Bed number is required')
        .isAlphanumeric()
        .withMessage('Bed number can only contain letters and numbers'),
    
    body('admission_reason')
        .trim()
        .isLength({ min: 5, max: 500 })
        .withMessage('Admission reason must be between 5 and 500 characters'),
    
    body('urgency_level')
        .isIn(['low', 'medium', 'high', 'critical'])
        .withMessage('Urgency level must be low, medium, high, or critical'),
    
    handleValidationErrors
];

const validatePayment = [
    body('phone_number')
        .trim()
        .matches(/^254[0-9]{9}$/)
        .withMessage('Phone number must be in format: 254XXXXXXXXX'),
    
    body('amount')
        .isFloat({ min: 1 })
        .withMessage('Amount must be a positive number'),
    
    body('transaction_type')
        .isIn(['appointment', 'registration', 'admission'])
        .withMessage('Transaction type must be appointment, registration, or admission'),
    
    handleValidationErrors
];

// Validate date range
const validateDateRange = [
    query('start_date')
        .optional()
        .isISO8601()
        .withMessage('Invalid start date format'),
    
    query('end_date')
        .optional()
        .isISO8601()
        .withMessage('Invalid end date format')
        .custom((value, { req }) => {
            if (req.query.start_date && value) {
                const start = new Date(req.query.start_date);
                const end = new Date(value);
                if (start > end) {
                    throw new Error('Start date cannot be after end date');
                }
            }
            return true;
        }),
    
    handleValidationErrors
];

// Validate MongoDB ID
const validateMongoId = (paramName) => [
    param(paramName)
        .isMongoId()
        .withMessage(`Invalid ${paramName} format`),
    
    handleValidationErrors
];

// Duplicate booking prevention middleware
const preventDuplicateBooking = async (req, res, next) => {
    try {
        const { getDatabase } = require('../config/database');
        const db = getDatabase();
        
        const { patient_id, doctor_id, appointment_date, appointment_time } = req.body;
        
        // Check for existing appointment at the same time
        const existingAppointment = await db.collection('appointments').findOne({
            patient_id: patient_id,
            doctor_id: doctor_id,
            appointment_date: new Date(appointment_date),
            appointment_time: appointment_time,
            status: { $ne: 'cancelled' }
        });
        
        if (existingAppointment) {
            return res.status(409).json({
                success: false,
                message: 'Patient already has an appointment with this doctor at the specified time'
            });
        }
        
        // Check if doctor is available at that time
        const doctorAppointment = await db.collection('appointments').findOne({
            doctor_id: doctor_id,
            appointment_date: new Date(appointment_date),
            appointment_time: appointment_time,
            status: { $ne: 'cancelled' }
        });
        
        if (doctorAppointment) {
            return res.status(409).json({
                success: false,
                message: 'Doctor is not available at the specified time'
            });
        }
        
        next();
    } catch (error) {
        console.error('Duplicate booking check error:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking appointment availability'
        });
    }
};

// Rate limiting middleware (basic implementation)
const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
    const requests = new Map();
    
    return (req, res, next) => {
        const key = req.ip + '-' + req.user?.user_id || 'anonymous';
        const now = Date.now();
        const windowStart = now - windowMs;
        
        // Clean old entries
        for (const [ip, data] of requests.entries()) {
            if (data.firstRequest < windowStart) {
                requests.delete(ip);
            }
        }
        
        // Check current requests
        const requestData = requests.get(key) || { count: 0, firstRequest: now };
        
        if (requestData.count >= maxRequests) {
            return res.status(429).json({
                success: false,
                message: 'Too many requests, please try again later'
            });
        }
        
        requestData.count++;
        requestData.firstRequest = requestData.firstRequest || now;
        requests.set(key, requestData);
        
        next();
    };
};

// Sanitize input middleware
const sanitizeInput = (req, res, next) => {
    // Basic XSS prevention
    const sanitize = (obj) => {
        if (typeof obj !== 'object' || obj === null) {
            return obj;
        }
        
        if (Array.isArray(obj)) {
            return obj.map(sanitize);
        }
        
        const sanitized = {};
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string') {
                // Remove potentially dangerous characters
                sanitized[key] = value
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#x27;')
                    .replace(/\//g, '&#x2F;');
            } else {
                sanitized[key] = sanitize(value);
            }
        }
        return sanitized;
    };
    
    if (req.body) {
        req.body = sanitize(req.body);
    }
    if (req.query) {
        req.query = sanitize(req.query);
    }
    if (req.params) {
        req.params = sanitize(req.params);
    }
    
    next();
};

module.exports = {
    validatePatientRegistration,
    validateLogin,
    validateAppointmentBooking,
    validateAdmission,
    validatePayment,
    validateDateRange,
    validateMongoId,
    preventDuplicateBooking,
    rateLimit,
    sanitizeInput,
    handleValidationErrors
};
