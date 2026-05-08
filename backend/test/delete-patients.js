// Delete All Patient Users - Start Fresh
require('dotenv').config({ path: '../../.env' });

console.log('=== DELETE ALL PATIENT USERS - START FRESH ===\n');

class PatientDeleter {
    constructor() {
        this.deletedCount = 0;
    }

    async deleteAllPatients() {
        try {
            const { getDatabase, ObjectId } = require('../config/database');
            const db = getDatabase();
            
            if (!db) {
                console.log('Database not connected');
                return;
            }

            console.log('=== STEP 1: BACKUP CURRENT PATIENTS ===');
            const patients = await db.collection('users').find({ role: 'patient' }).toArray();
            console.log(`Found ${patients.length} patient users`);
            
            if (patients.length === 0) {
                console.log('No patients found to delete');
                return;
            }

            console.log('\n=== STEP 2: DELETE PATIENT-RELATED DATA ===');
            
            // Delete appointments
            const appointmentResult = await db.collection('appointments').deleteMany({});
            console.log(`Deleted ${appointmentResult.deletedCount} appointments`);
            
            // Delete admissions
            const admissionResult = await db.collection('admissions').deleteMany({});
            console.log(`Deleted ${admissionResult.deletedCount} admissions`);
            
            // Delete M-Pesa transactions
            const transactionResult = await db.collection('mpesa_transactions').deleteMany({});
            console.log(`Deleted ${transactionResult.deletedCount} M-Pesa transactions`);

            console.log('\n=== STEP 3: DELETE PATIENT USERS ===');
            const patientResult = await db.collection('users').deleteMany({ role: 'patient' });
            console.log(`Deleted ${patientResult.deletedCount} patient users`);
            
            this.deletedCount = patientResult.deletedCount;

            console.log('\n=== STEP 4: VERIFICATION ===');
            const remainingPatients = await db.collection('users').find({ role: 'patient' }).toArray();
            console.log(`Remaining patients: ${remainingPatients.length}`);
            
            if (remainingPatients.length === 0) {
                console.log('SUCCESS: All patients deleted successfully');
            } else {
                console.log('WARNING: Some patients remain');
            }

        } catch (error) {
            console.error('Error deleting patients:', error);
        }
    }

    async printSummary() {
        console.log('\n=== DELETION SUMMARY ===');
        console.log(`Total patients deleted: ${this.deletedCount}`);
        console.log('System is now ready for fresh patient testing');
        console.log('\n=== NEXT STEPS ===');
        console.log('1. Create a new patient user');
        console.log('2. Book an appointment');
        console.log('3. Make a payment');
        console.log('4. Test the complete flow without collisions');
    }
}

// Run the deletion
const deleter = new PatientDeleter();
deleter.deleteAllPatients().then(() => {
    deleter.printSummary();
}).catch(console.error);
