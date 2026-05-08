// Discharge Controller
const { getDatabase, ObjectId } = require('../config/database');

// Process discharge
const processDischarge = async (req, res) => {
    try {
        const { 
            admission_id, 
            discharge_notes, 
            medications, 
            follow_up_instructions,
            baby_condition,
            mother_condition,
            baby_gender,
            baby_weight,
            delivery_type,
            discharge_date,
            ward_number,
            bed_number
        } = req.body;
        const userId = req.user.user_id;
        
        const db = getDatabase();
        
        // Check if admission exists and is not discharged
        const admission = await db.collection('admissions').findOne({
            _id: new ObjectId(admission_id),
            is_discharged: false
        });
        
        if (!admission) {
            return res.status(404).json({ success: false, message: 'Admission not found or already discharged' });
        }
        
        // Get patient information using user_id if it's a string, or _id
        const patient = await db.collection('users').findOne({
            _id: admission.patient_id instanceof ObjectId ? admission.patient_id : new ObjectId(admission.patient_id)
        });
        
        // Create comprehensive discharge record
        const dischargeRecord = {
            admission_id: new ObjectId(admission_id),
            patient_id: admission.patient_id,
            patient_name: patient ? (patient.full_name || `${patient.first_name || ''} ${patient.last_name || ''}`.trim()) : 'Unknown',
            date_admitted: admission.admission_date,
            date_released: discharge_date ? new Date(discharge_date) : new Date(),
            baby_condition: baby_condition || '',
            mother_condition: mother_condition || '',
            baby_gender: baby_gender || '',
            baby_weight: baby_weight || '',
            delivery_type: delivery_type || '',
            discharge_notes: discharge_notes || '',
            medications: medications || '',
            follow_up_instructions: follow_up_instructions || '',
            discharged_by: userId,
            ward_number: ward_number || admission.ward_number || '',
            bed_number: bed_number || admission.bed_number || '',
            created_at: new Date()
        };
        
        // Insert discharge record
        await db.collection('discharges').insertOne(dischargeRecord);
        
        // Update admission as discharged
        await db.collection('admissions').updateOne(
            { _id: new ObjectId(admission_id) },
            { 
                $set: { 
                    is_discharged: true,
                    discharge_date: dischargeRecord.date_released,
                    discharge_notes,
                    medications,
                    follow_up_instructions,
                    baby_condition,
                    mother_condition,
                    discharged_by: userId,
                    updated_at: new Date()
                }
            }
        );
        
        // Free the bed assigned to this patient - logic improved to find by bed_number/ward
        await db.collection('beds').updateOne(
            { 
                ward_number: ward_number || admission.ward_number,
                bed_number: bed_number || admission.bed_number
            },
            { 
                $set: { 
                    status: 'available',
                    patient_id: null,
                    assigned_date: null
                }
            }
        );
        
        res.json({ 
            success: true, 
            message: 'Discharge processed successfully', 
            discharge_record: dischargeRecord
        });
    } catch (error) {
        console.error('Discharge process error:', error);
        res.status(500).json({ success: false, message: 'Failed to process discharge' });
    }
};

// Get patient's discharge records
const getMyDischargeRecords = async (req, res) => {
    try {
        const patientId = req.user.user_id;
        const db = getDatabase();
        
        const records = await db.collection('discharges').find({
            patient_id: patientId
        }).sort({ date_released: -1 }).toArray();
        
        res.json({ success: true, records });
    } catch (error) {
        console.error('Discharge records error:', error);
        res.status(500).json({ success: false, message: 'Error loading discharge records' });
    }
};

// Get all discharge records (for doctors/admins)
const getAllDischargeRecords = async (req, res) => {
    try {
        const db = getDatabase();
        
        const records = await db.collection('discharges')
            .find({})
            .sort({ date_released: -1 })
            .toArray();
        
        res.json({ success: true, records });
    } catch (error) {
        console.error('Discharge records error:', error);
        res.status(500).json({ success: false, message: 'Error loading discharge records' });
    }
};

module.exports = {
    processDischarge,
    getMyDischargeRecords,
    getAllDischargeRecords
};
