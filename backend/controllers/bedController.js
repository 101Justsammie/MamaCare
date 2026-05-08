// Bed Management Controller
const { getDatabase, ObjectId } = require('../config/database');

// Initialize beds (run once to setup the system)
const initializeBeds = async (req, res) => {
    try {
        const db = getDatabase();
        
        // Clear existing beds
        await db.collection('beds').deleteMany({});
        
        // Create 4 wards with proper names and 6 beds each
        const wards = ['Ward A', 'Ward B', 'Ward C', 'Ward D'];
        const beds = [];
        
        wards.forEach((ward, index) => {
            const wardLetter = String.fromCharCode(65 + index); // A, B, C, D
            for (let i = 1; i <= 6; i++) {
                beds.push({
                    ward_name: ward,
                    ward_number: wardLetter,
                    bed_number: `${wardLetter}${i}`,
                    status: 'available',
                    patient_id: null,
                    assigned_date: null,
                    created_at: new Date()
                });
            }
        });
        
        await db.collection('beds').insertMany(beds);
        
        res.json({ 
            success: true, 
            message: 'Beds initialized successfully',
            total_beds: beds.length,
            beds_per_ward: 6,
            wards: ['Ward A', 'Ward B', 'Ward C', 'Ward D']
        });
    } catch (error) {
        console.error('Bed initialization error:', error);
        res.status(500).json({ success: false, message: 'Failed to initialize beds' });
    }
};

// Get all beds with status
const getAllBeds = async (req, res) => {
    try {
        const db = getDatabase();
        
        const beds = await db.collection('beds')
            .find({})
            .sort({ ward_number: 1, bed_number: 1 })
            .toArray();
        
        // Calculate statistics
        const totalBeds = beds.length;
        const availableBeds = beds.filter(bed => bed.status === 'available').length;
        const occupiedBeds = beds.filter(bed => bed.status === 'occupied').length;
        
        // Group by ward
        const wardStats = {};
        beds.forEach(bed => {
            const wn = bed.ward_number || 'Unknown';
            if (!wardStats[wn]) {
                wardStats[wn] = { total: 0, available: 0, occupied: 0 };
            }
            wardStats[wn].total++;
            if (bed.status === 'available') wardStats[wn].available++;
            if (bed.status === 'occupied') wardStats[wn].occupied++;
        });
        
        res.json({ 
            success: true, 
            beds,
            statistics: {
                total_beds: totalBeds,
                available_beds: availableBeds,
                occupied_beds: occupiedBeds,
                occupancy_rate: ((occupiedBeds / totalBeds) * 100).toFixed(1)
            },
            ward_statistics: wardStats
        });
    } catch (error) {
        console.error('Get beds error:', error);
        res.status(500).json({ success: false, message: 'Error loading beds' });
    }
};

// Get available beds
const getAvailableBeds = async (req, res) => {
    try {
        const db = getDatabase();
        
        const availableBeds = await db.collection('beds')
            .find({ status: 'available' })
            .sort({ ward_number: 1, bed_number: 1 })
            .toArray();
        
        res.json({ 
            success: true, 
            available_beds: availableBeds,
            count: availableBeds.length
        });
    } catch (error) {
        console.error('Get available beds error:', error);
        res.status(500).json({ success: false, message: 'Error loading available beds' });
    }
};

// Assign bed to patient
const assignBed = async (req, res) => {
    try {
        const { bed_id, patient_id } = req.body;
        
        const db = getDatabase();
        
        // Check if bed exists and is available
        const bed = await db.collection('beds').findOne({
            _id: new ObjectId(bed_id)
        });
        
        if (!bed) {
            return res.status(404).json({ success: false, message: 'Bed not found' });
        }
        
        if (bed.status !== 'available') {
            return res.status(400).json({ success: false, message: 'Bed is not available' });
        }
        
        // Assign bed to patient
        await db.collection('beds').updateOne(
            { _id: new ObjectId(bed_id) },
            { 
                $set: { 
                    status: 'occupied',
                    patient_id: patient_id,
                    assigned_date: new Date()
                }
            }
        );
        
        res.json({ 
            success: true, 
            message: `Bed ${bed.bed_number} in Ward ${bed.ward} assigned successfully`,
            assigned_bed: {
                ward: bed.ward,
                bed_number: bed.bed_number
            }
        });
    } catch (error) {
        console.error('Assign bed error:', error);
        res.status(500).json({ success: false, message: 'Error assigning bed' });
    }
};

// Release bed (free bed when patient is discharged)
const releaseBed = async (req, res) => {
    try {
        const { patient_id } = req.body;
        
        const db = getDatabase();
        
        // Find bed occupied by this patient
        const bed = await db.collection('beds').findOne({
            patient_id: patient_id,
            status: 'occupied'
        });
        
        if (!bed) {
            return res.status(404).json({ success: false, message: 'No occupied bed found for this patient' });
        }
        
        // Release bed
        await db.collection('beds').updateOne(
            { _id: bed._id },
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
            message: `Bed ${bed.bed_number} in Ward ${bed.ward} released successfully`,
            released_bed: {
                ward: bed.ward,
                bed_number: bed.bed_number
            }
        });
    } catch (error) {
        console.error('Release bed error:', error);
        res.status(500).json({ success: false, message: 'Error releasing bed' });
    }
};

// Get bed statistics
const getBedStatistics = async (req, res) => {
    try {
        const db = getDatabase();
        
        const beds = await db.collection('beds').find({}).toArray();
        
        const totalBeds = beds.length;
        const availableBeds = beds.filter(bed => bed.status === 'available').length;
        const occupiedBeds = beds.filter(bed => bed.status === 'occupied').length;
        
        // Ward-wise statistics
        const wardStats = {};
        beds.forEach(bed => {
            const wn = bed.ward_number || 'Unknown';
            if (!wardStats[wn]) {
                wardStats[wn] = { total: 0, available: 0, occupied: 0 };
            }
            wardStats[wn].total++;
            if (bed.status === 'available') wardStats[wn].available++;
            if (bed.status === 'occupied') wardStats[wn].occupied++;
        });
        
        res.json({ 
            success: true, 
            statistics: {
                total_beds: totalBeds,
                available_beds: availableBeds,
                occupied_beds: occupiedBeds,
                occupancy_rate: ((occupiedBeds / totalBeds) * 100).toFixed(1)
            },
            ward_statistics: wardStats
        });
    } catch (error) {
        console.error('Bed statistics error:', error);
        res.status(500).json({ success: false, message: 'Error loading bed statistics' });
    }
};

// Get beds by ward
const getBedsByWard = async (req, res) => {
    try {
        const { ward } = req.params;
        const db = getDatabase();
        
        const beds = await db.collection('beds')
            .find({ ward_number: ward })
            .sort({ bed_number: 1 })
            .toArray();
        
        res.json({ 
            success: true, 
            beds: beds,
            count: beds.length
        });
    } catch (error) {
        console.error('Get beds by ward error:', error);
        res.status(500).json({ success: false, message: 'Error loading beds for ward' });
    }
};

module.exports = {
    initializeBeds,
    getAllBeds,
    getAvailableBeds,
    assignBed,
    releaseBed,
    getBedStatistics,
    getBedsByWard
};
