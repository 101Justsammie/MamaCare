/**
 * Additional validation enhancements for MamaCare system
 * These provide real-world validation checks for maternity services
 */

const { getDatabase, ObjectId } = require('../config/database');

// Validate patient can book appointments (age, previous cancellations, etc.)
const validatePatientBookingEligibility = async (patientId) => {
    try {
        const db = getDatabase();
        
        const patient = await db.collection('users').findOne({ _id: new ObjectId(patientId) });
        if (!patient) throw new Error('Patient not found');
        
        // Check for excessive cancellations (more than 3 in 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentCancellations = await db.collection('appointments').countDocuments({
            patient_id: patientId,
            status: 'cancelled',
            updated_at: { $gte: thirtyDaysAgo }
        });
        
        if (recentCancellations > 3) {
            return { 
                eligible: false, 
                reason: 'Too many cancellations. Please contact support.' 
            };
        }
        
        // Check for active admission
        const activeAdmission = await db.collection('admissions').findOne({
            patient_id: patientId,
            is_discharged: false
        });
        
        if (activeAdmission) {
            return { 
                eligible: false, 
                reason: 'Patient already has an active admission' 
            };
        }
        
        return { eligible: true };
    } catch (error) {
        throw error;
    }
};

// Validate appointment time is reasonable (business hours, not too far in future)
const validateAppointmentTiming = (appointmentDate, appointmentTime) => {
    const [hours, minutes] = appointmentTime.split(':').map(Number);
    
    // Check business hours (8 AM to 6 PM)
    if (hours < 8 || (hours >= 18)) {
        return {
            valid: false,
            reason: 'Appointments are available between 8:00 AM and 6:00 PM'
        };
    }
    
    // Check appointment is not too far in future (max 3 months)
    const maxDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    if (new Date(appointmentDate) > maxDate) {
        return {
            valid: false,
            reason: 'Appointments can only be booked up to 3 months in advance'
        };
    }
    
    // Check appointment is not in past
    const appointmentDateTime = new Date(appointmentDate);
    appointmentDateTime.setHours(hours, minutes, 0);
    
    if (appointmentDateTime < new Date()) {
        return {
            valid: false,
            reason: 'Cannot book appointments in the past'
        };
    }
    
    return { valid: true };
};

// Validate walk-in patient information
const validateWalkInPatient = async (fullName, idNumber, phoneNumber) => {
    const errors = [];
    
    // Name validation
    if (!fullName || fullName.trim().length < 2) {
        errors.push('Full name must be at least 2 characters');
    }
    
    if (!/^[a-zA-Z\s]+$/.test(fullName)) {
        errors.push('Name can only contain letters and spaces');
    }
    
    // ID number validation
    if (!idNumber || !/^\d{6,20}$/.test(idNumber)) {
        errors.push('ID number must be 6-20 digits');
    }
    
    // Phone number validation (Kenya format)
    if (!phoneNumber || !/^254[0-9]{9}$/.test(phoneNumber)) {
        errors.push('Phone number must be in format 254XXXXXXXXX');
    }
    
    // Check if patient already exists
    const db = getDatabase();
    const existingPatient = await db.collection('users').findOne({
        $or: [{ id_number: idNumber }, { phone: phoneNumber }]
    });
    
    if (existingPatient) {
        errors.push('Patient already exists in the system');
    }
    
    return errors.length === 0 ? { valid: true } : { valid: false, errors };
};

// Validate admission details
const validateAdmissionDetails = async (wardId, bedNumber, deliveryType, patientType) => {
    const db = getDatabase();
    const errors = [];
    
    // Validate delivery type
    const validDeliveryTypes = ['normal', 'assisted', 'c-section'];
    if (!validDeliveryTypes.includes(deliveryType)) {
        errors.push(`Delivery type must be one of: ${validDeliveryTypes.join(', ')}`);
    }
    
    // Validate patient type
    const validPatientTypes = ['booked', 'walk-in'];
    if (!validPatientTypes.includes(patientType)) {
        errors.push(`Patient type must be one of: ${validPatientTypes.join(', ')}`);
    }
    
    // Validate ward exists
    const ward = await db.collection('wards').findOne({ _id: new ObjectId(wardId) });
    if (!ward) {
        errors.push('Ward not found');
    }
    
    // Validate bed is available
    const bed = await db.collection('beds').findOne({
        ward_id: wardId.toString(),
        bed_number: bedNumber
    });
    
    if (!bed) {
        errors.push('Bed not found');
    } else if (bed.status !== 'available') {
        errors.push(`Bed is not available (current status: ${bed.status})`);
    }
    
    return errors.length === 0 ? { valid: true } : { valid: false, errors };
};

// Calculate pregnancy risk level based on age and history
const calculatePregnancyRiskLevel = async (patientId) => {
    const db = getDatabase();
    
    try {
        const patient = await db.collection('users').findOne({ _id: new ObjectId(patientId) });
        if (!patient) throw new Error('Patient not found');
        
        // Get admission history
        const admissions = await db.collection('admissions')
            .find({ patient_id: patientId })
            .toArray();
        
        let riskLevel = 'low';
        
        // Analyze risk factors
        if (admissions.length > 3) {
            riskLevel = 'medium'; // Multiple previous admissions
        }
        
        // Check for emergency admissions
        const emergencyAdmissions = admissions.filter(a => 
            a.priority_level === 'critical' || a.priority_level === 'high'
        );
        
        if (emergencyAdmissions.length > 0) {
            riskLevel = 'high';
        }
        
        return riskLevel;
    } catch (error) {
        console.error('Error calculating risk level:', error);
        return 'unknown';
    }
};

// Validate discharge details
const validateDischargeDetails = async (admissionId, motherCondition, babyCondition) => {
    const db = getDatabase();
    const errors = [];
    
    // Find admission
    const admission = await db.collection('admissions').findOne({
        _id: new ObjectId(admissionId)
    });
    
    if (!admission) {
        errors.push('Admission not found');
        return { valid: false, errors };
    }
    
    if (admission.is_discharged) {
        errors.push('Patient has already been discharged');
    }
    
    // Validate conditions
    const validConditions = ['stable', 'good', 'fair', 'critical'];
    if (!validConditions.includes(motherCondition)) {
        errors.push(`Mother condition must be one of: ${validConditions.join(', ')}`);
    }
    
    if (!validConditions.includes(babyCondition)) {
        errors.push(`Baby condition must be one of: ${validConditions.join(', ')}`);
    }
    
    return errors.length === 0 ? { valid: true } : { valid: false, errors };
};

// Validate payment amount for service type
const validatePaymentAmount = (serviceType, amount) => {
    // Define service rates (in KES)
    const serviceRates = {
        'routine-checkup': { min: 500, max: 1500 },
        'antenatal': { min: 1000, max: 2000 },
        'delivery-prep': { min: 2000, max: 5000 },
        'emergency-admission': { min: 3000, max: 10000 },
        'walk-in-registration': { min: 500, max: 2000 }
    };
    
    const rate = serviceRates[serviceType];
    if (!rate) {
        return {
            valid: false,
            reason: `Unknown service type: ${serviceType}`
        };
    }
    
    if (amount < rate.min || amount > rate.max) {
        return {
            valid: false,
            reason: `Amount for ${serviceType} must be between KES ${rate.min} and KES ${rate.max}`
        };
    }
    
    return { valid: true, recommended_amount: rate.min };
};

module.exports = {
    validatePatientBookingEligibility,
    validateAppointmentTiming,
    validateWalkInPatient,
    validateAdmissionDetails,
    calculatePregnancyRiskLevel,
    validateDischargeDetails,
    validatePaymentAmount
};
