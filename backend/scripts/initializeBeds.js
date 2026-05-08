// Initialize Beds Script
const { getDatabase, ObjectId } = require('../config/database');

async function initializeBeds() {
    try {
        console.log('Starting bed initialization...');
        
        const db = await getDatabase();
        
        if (!db) {
            console.error('Database not available');
            return;
        }
        
        // Clear existing beds
        console.log('Clearing existing beds...');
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
        
        console.log(`Creating ${beds.length} beds in 4 wards...`);
        
        const result = await db.collection('beds').insertMany(beds);
        
        console.log('Bed initialization completed successfully!');
        console.log(`Total beds created: ${result.insertedCount}`);
        console.log('Beds per ward: 6');
        console.log('Wards: A, B, C, D');
        
        // Display bed summary
        const bedSummary = await db.collection('beds').find({}).toArray();
        console.log('\nBed Summary:');
        bedSummary.forEach(bed => {
            console.log(`Ward ${bed.ward}, Bed ${bed.bed_number}: ${bed.status}`);
        });
        
        return result;
    } catch (error) {
        console.error('Bed initialization error:', error);
        throw error;
    }
}

// Run if called directly
if (require.main === module) {
    initializeBeds()
        .then(() => {
            console.log('Bed initialization completed successfully!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Bed initialization failed:', error);
            process.exit(1);
        });
}

module.exports = { initializeBeds };
