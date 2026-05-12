// Appointment Controller
const { getDatabase, ObjectId } = require('../config/database');

// Create appointment
const createAppointment = async (req, res) => {
    try {
        const { appointment_date, appointment_time, service_type } = req.body;
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        const result = await db.collection('appointments').insertOne({
            patient_id: patientId,
            appointment_date: new Date(appointment_date),
            appointment_time,
            service_type,
            created_at: new Date(),
            payment_status: 'pending',
            booking_confirmed: false
        });
        
        res.json({ success: true, appointment_id: result.insertedId });
    } catch (error) {
        console.error('Appointment creation error:', error);
        res.status(500).json({ success: false, message: 'Failed to create appointment' });
    }
};

// Get user appointments
const getMyAppointments = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        
        const db = getDatabase();
        
        const rawAppointments = await db.collection('appointments').find({
            patient_id: patientId
        }).sort({ appointment_date: -1 }).toArray();

        // Project appointment_id explicitly so frontend can reference it
        const appointments = rawAppointments.map(appt => ({
            ...appt,
            appointment_id: appt._id.toString()
        }));
        
        res.json({ success: true, appointments });
    } catch (error) {
        console.error('Appointments error:', error);
        res.status(500).json({ success: false, message: 'Error loading appointments' });
    }
};

// Get payment status for appointment
const getPaymentStatus = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        
        const db = getDatabase();
        
        const appointment = await db.collection('appointments').findOne({
            _id: new ObjectId(appointmentId)
        });
        
        // Check for any related M-Pesa transactions
        const transaction = await db.collection('mpesa_transactions').findOne({
            related_id: appointmentId,
            transaction_type: 'booking'
        }, { sort: { created_at: -1 } });
        
        let payment_status = 'pending';
        let booking_confirmed = false;
        
        if (transaction) {
            payment_status = transaction.status;
            
            // If transaction is completed, check if appointment was updated
            if (transaction.status === 'completed') {
                booking_confirmed = appointment?.booking_confirmed || false;
                payment_status = appointment?.payment_status || 'paid';
            }
        } else {
            // No transaction found, check appointment status
            payment_status = appointment?.payment_status || 'pending';
            booking_confirmed = appointment?.booking_confirmed || false;
        }
        
        res.json({ 
            success: true, 
            payment_status: payment_status,
            booking_confirmed: booking_confirmed,
            transaction_status: transaction?.status
        });
    } catch (error) {
        console.error('Payment status error:', error);
        res.status(500).json({ success: false, message: 'Error checking payment status' });
    }
};

// Get all appointments (for doctors)
const getAllAppointments = async (req, res) => {
    try {
        const db = getDatabase();
        
        // Only doctors and admins can access all appointments
        if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        
        const appointments = await db.collection('appointments')
            .aggregate([
                {
                    $lookup: {
                        from: 'users',
                        localField: 'patient_id',
                        foreignField: 'user_id',
                        as: 'patient_info'
                    }
                },
                {
                    $unwind: '$patient_info'
                },
                {
                    $lookup: {
                        from: 'admissions',
                        localField: 'patient_id',
                        foreignField: 'patient_id',
                        as: 'admission_info'
                    }
                },
                {
                    $unwind: {
                        path: '$admission_info',
                        preserveNullAndEmptyArrays: true
                    }
                },
                {
                    $match: {
                        $or: [
                            { 'admission_info.is_discharged': false },
                            { 'admission_info.is_discharged': { $exists: false } }
                        ]
                    }
                },
                {
                    $project: {
                        appointment_id: '$_id',
                        patient_id: 1,
                        patient_name: '$patient_info.full_name',
                        patient_email: '$patient_info.email',
                        phone_number: '$patient_info.phone',
                        appointment_date: 1,
                        appointment_time: 1,
                        service_type: 1,
                        appointment_type: 1,
                        status: 1,
                        payment_status: 1,
                        ward_number: '$admission_info.ward_number',
                        bed_number: '$admission_info.bed_number',
                        created_at: 1
                    }
                }
            ])
            .toArray();

        const walkins = await db.collection('walk_in_registrations')
            .aggregate([
                {
                    $lookup: {
                        from: 'users',
                        localField: 'patient_id',
                        foreignField: '_id',
                        as: 'patient_info'
                    }
                },
                {
                    $unwind: '$patient_info'
                },
                {
                    $project: {
                        appointment_id: '$_id',
                        patient_id: 1,
                        patient_name: '$patient_info.full_name',
                        patient_email: '$patient_info.email',
                        phone_number: '$patient_info.phone',
                        appointment_date: '$registration_date',
                        appointment_time: { $literal: 'Walk-in' },
                        service_type: '$urgency_level',
                        appointment_type: { $literal: 'walk-in' },
                        status: 1,
                        payment_status: 1,
                        created_at: 1
                    }
                }
            ])
            .toArray();

        // Merge and sort by date descending
        const allAppointments = [...appointments, ...walkins].sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
        
        res.json({ success: true, appointments: allAppointments });
    } catch (error) {
        console.error('Get all appointments error:', error);
        res.status(500).json({ success: false, message: 'Error loading appointments' });
    }
};

// Complete appointment
const completeAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        
        // Only doctors and admins can complete appointments
        if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        
        const db = getDatabase();
        
        const result = await db.collection('appointments').updateOne(
            { _id: new ObjectId(appointmentId) },
            { 
                $set: { 
                    status: 'completed',
                    completed_at: new Date(),
                    completed_by: req.user.user_id
                }
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }
        
        res.json({ success: true, message: 'Appointment marked as completed' });
    } catch (error) {
        console.error('Complete appointment error:', error);
        res.status(500).json({ success: false, message: 'Error completing appointment' });
    }
};

// Cancel appointment
const cancelAppointment = async (req, res) => {
    try {
        const appointmentId = req.params.id;
        
        // Only doctors and admins can cancel appointments
        if (req.user.role !== 'doctor' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        
        const db = getDatabase();
        
        const result = await db.collection('appointments').updateOne(
            { _id: new ObjectId(appointmentId) },
            { 
                $set: { 
                    status: 'cancelled',
                    cancelled_at: new Date(),
                    cancelled_by: req.user.user_id
                }
            }
        );
        
        if (result.matchedCount === 0) {
            return res.status(404).json({ success: false, message: 'Appointment not found' });
        }
        
        res.json({ success: true, message: 'Appointment cancelled successfully' });
    } catch (error) {
        console.error('Cancel appointment error:', error);
        res.status(500).json({ success: false, message: 'Error cancelling appointment' });
    }
};

module.exports = {
    createAppointment,
    getMyAppointments,
    getPaymentStatus,
    getAllAppointments,
    completeAppointment,
    cancelAppointment
};
