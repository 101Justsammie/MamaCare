// Admission Controller
const { getDatabase, ObjectId } = require('../config/database');

// Create admission
const createAdmission = async (req, res) => {
    try {
        const { ward_number, bed_number, delivery_type, notes, patient_type } = req.body;
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        // Check if patient already has active admission
        const existingAdmission = await db.collection('admissions').findOne({
            patient_id: patientId,
            is_discharged: false
        });
        
        if (existingAdmission) {
            return res.status(400).json({ success: false, message: 'Patient already has an active admission' });
        }
        
        // Generate unique admission number
        const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const admissionNumber = `ADM-${dateCode}-${randomNum}`;

        const result = await db.collection('admissions').insertOne({
            admissionNumber,
            patient_id: patientId,
            ward_number,
            bed_number,
            delivery_type: delivery_type || 'Normal',
            notes: notes || '',
            patient_type: patient_type || 'normal',
            admission_date: new Date(),
            is_discharged: false,
            status: 'admitted',
            created_at: new Date()
        });
        
        // Update bed status
        await db.collection('beds').updateOne(
            { ward_number, bed_number },
            { $set: { status: 'occupied', patient_id: patientId, assigned_date: new Date() } }
        );
        
        res.json({ success: true, admission_id: result.insertedId });
    } catch (error) {
        console.error('Admission creation error:', error);
        res.status(500).json({ success: false, message: 'Failed to create admission' });
    }
};

// Get patient's admission
const getMyAdmission = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        console.log(`[getMyAdmission] Fetching admission for patient: ${patientId}`);
        
        const admission = await db.collection('admissions').findOne({
            patient_id: patientId,
            is_discharged: false
        });
        
        if (!admission) {
            console.log(`[getMyAdmission] No active admission found for patient: ${patientId}`);
            console.log(`[getMyAdmission] Check: Is M-Pesa callback creating admissions?`);
            console.log(`[getMyAdmission] Check: Are beds initialized in database?`);
            
            // Debug info for system admin
            const totalAdmissions = await db.collection('admissions').countDocuments({});
            const totalBeds = await db.collection('beds').countDocuments({});
            const availableBeds = await db.collection('beds').countDocuments({ status: 'available' });
            
            return res.json({ 
                success: false, 
                message: 'No active admission found', 
                admitted: false,
                debug: {
                    patient_id: patientId,
                    total_admissions: totalAdmissions,
                    total_beds: totalBeds,
                    available_beds: availableBeds
                }
            });
        }
        
        console.log(`[getMyAdmission] Active admission found for patient ${patientId}: ${admission._id}`);
        console.log(`[getMyAdmission] Admission: Ward ${admission.ward_number}, Bed ${admission.bed_number}`);
        
        res.json({ success: true, admitted: true, admission });
    } catch (error) {
        console.error('Admission status error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error loading admission status', 
            error: error.message 
        });
    }
};

// Get all admissions (for doctors/admins)
const getAllAdmissions = async (req, res) => {
    try {
        const db = getDatabase();
        
        const admissions = await db.collection('admissions')
            .aggregate([
                { $match: { is_discharged: false } },
                {
                    $addFields: {
                        patient_obj_id: { $toObjectId: "$patient_id" }
                    }
                },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'patient_obj_id',
                        foreignField: '_id',
                        as: 'patient_info'
                    }
                },
                { $unwind: { path: '$patient_info', preserveNullAndEmptyArrays: true } },
                {
                    $lookup: {
                        from: 'appointments',
                        localField: 'patient_id',
                        foreignField: 'patient_id',
                        as: 'appointments'
                    }
                },
                {
                    $project: {
                        admission_id: '$_id',
                        patient_id: '$patient_id',
                        patient_name: { 
                            $ifNull: [
                                '$patient_info.full_name', 
                                { $concat: ['$patient_info.first_name', ' ', '$patient_info.last_name'] },
                                'Unknown Patient'
                            ]
                        },
                        patient_email: '$patient_info.email',
                        phone_number: '$patient_info.phone',
                        ward_number: '$ward_number',
                        bed_number: '$bed_number',
                        delivery_type: '$delivery_type',
                        admission_date: '$admission_date',
                        is_discharged: '$is_discharged',
                        patient_type: '$patient_type',
                        status: '$status',
                        payment_status: { 
                            $ifNull: [
                                { $arrayElemAt: ['$appointments.payment_status', 0] },
                                'walk-in'
                            ]
                        }
                    }
                },
                { $sort: { admission_date: -1 } }
            ])
            .toArray();
        
        res.json({ success: true, admissions });
    } catch (error) {
        console.error('All admissions error:', error);
        res.status(500).json({ success: false, message: 'Error loading admissions' });
    }
};

// Get active admissions (for doctors/admins) - optimized for discharge page
const getActiveAdmissions = async (req, res) => {
    try {
        const db = getDatabase();
        
        const admissions = await db.collection('admissions')
            .aggregate([
                { $match: { is_discharged: false } },
                {
                    $addFields: {
                        patient_obj_id: { $toObjectId: "$patient_id" }
                    }
                },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'patient_obj_id',
                        foreignField: '_id',
                        as: 'patient_info'
                    }
                },
                { $unwind: { path: '$patient_info', preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        admission_id: '$_id',
                        patient_id: '$patient_id',
                        patient_name: { 
                            $ifNull: [
                                '$patient_info.full_name', 
                                { $concat: ['$patient_info.first_name', ' ', '$patient_info.last_name'] },
                                'Unknown Patient'
                            ]
                        },
                        ward_number: '$ward_number',
                        bed_number: '$bed_number',
                        admission_date: '$admission_date',
                        patient_type: '$patient_type',
                        delivery_type: '$delivery_type',
                        status: '$status'
                    }
                },
                { $sort: { admission_date: -1 } }
            ])
            .toArray();
        
        res.json({ success: true, admissions });
    } catch (error) {
        console.error('Active admissions error:', error);
        res.status(500).json({ success: false, message: 'Error loading active admissions' });
    }
};

// Delete booking (appointment)
const deleteBooking = async (req, res) => {
    try {
        const { appointment_id } = req.params;
        const db = getDatabase();
        
        const appointment = await db.collection('appointments').findOne({
            _id: new ObjectId(appointment_id)
        });
        
        if (!appointment) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }
        
        if (appointment.payment_status === 'paid') {
            return res.status(400).json({ success: false, message: 'Cannot delete paid appointment' });
        }
        
        const result = await db.collection('appointments').deleteOne({
            _id: new ObjectId(appointment_id)
        });
        
        res.json({ success: true, message: 'Appointment deleted successfully' });
    } catch (error) {
        console.error('Delete booking error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete appointment' });
    }
};

module.exports = {
    createAdmission,
    getMyAdmission,
    getAllAdmissions,
    getActiveAdmissions,
    deleteBooking
};
