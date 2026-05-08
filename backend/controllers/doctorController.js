// Doctor Controller
const { getDatabase, ObjectId } = require('../config/database');

// Register walk-in patient
const registerWalkIn = async (req, res) => {
    try {
        const { full_name, id_number, phone_number, email, symptoms, urgency_level } = req.body;
        
        const db = getDatabase();
        
        // Check if patient already exists (allow same phone for testing, prevent ID duplicates)
        const existingPatient = await db.collection('users').findOne({
            id_number
        });
        
        let patientId;
        if (existingPatient) {
            patientId = existingPatient._id;
        } else {
            // Create temporary patient record
            const result = await db.collection('users').insertOne({
                full_name,
                id_number,
                phone: phone_number,
                email,
                role: 'patient',
                is_walk_in: true,
                created_at: new Date()
            });
            patientId = result.insertedId;
        }
        
        // Create walk-in registration record
        const walkInResult = await db.collection('walk_in_registrations').insertOne({
            patient_id: patientId,
            doctor_id: req.user.user_id,
            registered_by: req.user.user_id,
            registered_by_role: req.user.role,
            symptoms,
            urgency_level,
            registration_date: new Date(),
            status: 'pending',
            created_at: new Date()
        });
        
        res.json({ 
            success: true, 
            patient_id: patientId,
            walk_in_id: walkInResult.insertedId,
            message: 'Walk-in patient registered successfully'
        });
    } catch (error) {
        console.error('Walk-in registration error:', error);
        res.status(500).json({ success: false, message: 'Failed to register walk-in patient' });
    }
};

// Get walk-in payment status
const getWalkInPaymentStatus = async (req, res) => {
    try {
        const walkInId = req.params.id;
        
        const db = getDatabase();
        
        const walkIn = await db.collection('walk_in_registrations').findOne({
            _id: new ObjectId(walkInId)
        });
        
        if (!walkIn) {
            return res.status(404).json({ success: false, message: 'Walk-in registration not found' });
        }
        
        let status = walkIn.status;
        let payment_status = walkIn.payment_status || 'pending';

        if (payment_status === 'pending') {
            // Check for any related M-Pesa transactions
            const transaction = await db.collection('mpesa_transactions').findOne({
                related_id: walkInId,
                transaction_type: 'walk-in'
            }, { sort: { created_at: -1 } });

            if (transaction) {
                if (transaction.status === 'completed') {
                    payment_status = 'paid';
                    status = 'confirmed';
                } else if (transaction.status === 'failed' || transaction.status === 'cancelled') {
                    payment_status = transaction.status;
                }
            }
        }
        
        res.json({ 
            success: true, 
            status: status,
            payment_status: payment_status
        });
    } catch (error) {
        console.error('Walk-in payment status error:', error);
        res.status(500).json({ success: false, message: 'Error checking payment status' });
    }
};

module.exports = {
    registerWalkIn,
    getWalkInPaymentStatus
};
