// backend/scripts/diagnose-admissions-issue.js
// Comprehensive diagnostic script to troubleshoot admissions not loading after payments

require('dotenv').config();
const { connectToDatabase, getDatabase, ObjectId } = require('../config/database');

async function diagnoseAdmissionsIssue() {
    console.log('\n' + '='.repeat(80));
    console.log('ADMISSIONS NOT LOADING - COMPREHENSIVE DIAGNOSTIC');
    console.log('='.repeat(80));
    
    // Connect to database first
    await connectToDatabase();
    const db = getDatabase();
    
    if (!db) {
        console.error('❌ CRITICAL: Database not connected');
        process.exit(1);
    }
    
    try {
        // 1. Check Beds Collection
        console.log('\n📋 1. BEDS COLLECTION INVENTORY');
        console.log('-'.repeat(80));
        
        const totalBeds = await db.collection('beds').countDocuments({});
        const availableBeds = await db.collection('beds').countDocuments({ status: 'available' });
        const occupiedBeds = await db.collection('beds').countDocuments({ status: 'occupied' });
        
        console.log(`Total beds in database: ${totalBeds}`);
        console.log(`Available beds: ${availableBeds}`);
        console.log(`Occupied beds: ${occupiedBeds}`);
        
        if (totalBeds === 0) {
            console.log('\n⚠️  WARNING: NO BEDS FOUND IN DATABASE!');
            console.log('   ACTION REQUIRED: Run the bed initialization script:');
            console.log('   npm run init-beds');
            console.log('   OR from backend/: node scripts/initializeBeds.js');
        } else {
            console.log('\n✅ Beds are initialized');
            
            // Show sample beds
            const sampleBeds = await db.collection('beds').find({}).limit(3).toArray();
            console.log('\nSample beds:');
            sampleBeds.forEach(bed => {
                console.log(`  - Ward: ${bed.ward_number}, Bed: ${bed.bed_number}, Status: ${bed.status}`);
            });
        }
        
        // 2. Check Appointments with Payments
        console.log('\n📋 2. RECENT PAID APPOINTMENTS');
        console.log('-'.repeat(80));
        
        const paidAppointments = await db.collection('appointments')
            .find({ payment_status: 'paid', booking_confirmed: true })
            .sort({ created_at: -1 })
            .limit(5)
            .toArray();
        
        console.log(`Paid appointments found: ${paidAppointments.length}`);
        
        if (paidAppointments.length === 0) {
            console.log('⚠️  No paid appointments found. Have any payments been processed?');
        } else {
            paidAppointments.forEach(apt => {
                console.log(`\nAppointment ID: ${apt._id}`);
                console.log(`  Patient ID: ${apt.patient_id}`);
                console.log(`  Payment Status: ${apt.payment_status}`);
                console.log(`  Booking Confirmed: ${apt.booking_confirmed}`);
                console.log(`  Created: ${apt.created_at}`);
            });
        }
        
        // 3. Check Admissions Collection
        console.log('\n📋 3. ADMISSIONS COLLECTION');
        console.log('-'.repeat(80));
        
        const totalAdmissions = await db.collection('admissions').countDocuments({});
        const activeAdmissions = await db.collection('admissions').countDocuments({ is_discharged: false });
        
        console.log(`Total admissions: ${totalAdmissions}`);
        console.log(`Active admissions: ${activeAdmissions}`);
        
        if (totalAdmissions === 0) {
            console.log('\n❌ CRITICAL: NO ADMISSIONS IN DATABASE!');
            console.log('   This explains why patients see empty admission list.');
        } else {
            console.log('\n✅ Admissions exist');
            
            // Show sample admissions
            const sampleAdmissions = await db.collection('admissions')
                .find({})
                .sort({ created_at: -1 })
                .limit(3)
                .toArray();
            
            console.log('\nRecent admissions:');
            sampleAdmissions.forEach(adm => {
                console.log(`  - Patient: ${adm.patient_id}, Ward: ${adm.ward_number}, Bed: ${adm.bed_number}`);
            });
        }
        
        // 4. Check M-Pesa Transactions
        console.log('\n📋 4. MPESA TRANSACTIONS');
        console.log('-'.repeat(80));
        
        const totalTransactions = await db.collection('mpesa_transactions').countDocuments({});
        const completedTransactions = await db.collection('mpesa_transactions').countDocuments({ status: 'completed' });
        const failedTransactions = await db.collection('mpesa_transactions').countDocuments({ status: 'failed' });
        
        console.log(`Total transactions: ${totalTransactions}`);
        console.log(`Completed: ${completedTransactions}`);
        console.log(`Failed: ${failedTransactions}`);
        
        if (completedTransactions > 0) {
            console.log('\n✅ M-Pesa payments are being processed');
            
            // Show recent completed transactions
            const recentTransactions = await db.collection('mpesa_transactions')
                .find({ status: 'completed' })
                .sort({ created_at: -1 })
                .limit(3)
                .toArray();
            
            console.log('\nRecent completed transactions:');
            recentTransactions.forEach(tx => {
                console.log(`  - Phone: ${tx.phone_number}, Amount: KES ${tx.amount}, Type: ${tx.transaction_type}`);
                console.log(`    Related ID: ${tx.related_id}`);
                console.log(`    Callback received: ${tx.callback_received_at ? 'Yes' : 'No'}`);
            });
        } else {
            console.log('\n⚠️  No completed M-Pesa transactions found');
            console.log('   Have users actually completed payments?');
        }
        
        // 5. Check Admission Errors
        console.log('\n📋 5. ADMISSION ERRORS (if any)');
        console.log('-'.repeat(80));
        
        const admissionErrors = await db.collection('admission_errors')
            .find({})
            .sort({ created_at: -1 })
            .limit(5)
            .toArray();
        
        if (admissionErrors.length === 0) {
            console.log('✅ No admission creation errors logged');
        } else {
            console.log(`⚠️  Found ${admissionErrors.length} admission errors:`);
            admissionErrors.forEach(err => {
                console.log(`\n  Error: ${err.error_message}`);
                console.log(`  Patient: ${err.patient_id}`);
                console.log(`  Time: ${err.created_at}`);
            });
        }
        
        // 6. Correlation Analysis
        console.log('\n📋 6. CORRELATION ANALYSIS');
        console.log('-'.repeat(80));
        
        // Find paid appointments without corresponding admissions
        const paidWithoutAdmission = [];
        for (const apt of paidAppointments) {
            const admission = await db.collection('admissions').findOne({
                patient_id: apt.patient_id,
                is_discharged: false
            });
            if (!admission) {
                paidWithoutAdmission.push(apt);
            }
        }
        
        if (paidWithoutAdmission.length > 0) {
            console.log(`\n❌ FOUND MISMATCH: ${paidWithoutAdmission.length} paid appointments without admissions:`);
            paidWithoutAdmission.forEach(apt => {
                console.log(`\n  Appointment ID: ${apt._id}`);
                console.log(`  Patient ID: ${apt.patient_id}`);
                console.log(`  Payment Date: ${apt.updated_at}`);
                console.log(`  STATUS: Payment successful but NO admission created!`);
            });
        } else {
            console.log('✅ All paid appointments have corresponding admissions');
        }
        
        // 7. Summary & Recommendations
        console.log('\n📊 DIAGNOSTIC SUMMARY & RECOMMENDATIONS');
        console.log('-'.repeat(80));
        
        const issues = [];
        const recommendations = [];
        
        if (totalBeds === 0) {
            issues.push('❌ No beds initialized');
            recommendations.push('Run: npm run init-beds (or node backend/scripts/initializeBeds.js)');
        }
        
        if (availableBeds === 0 && totalBeds > 0) {
            issues.push('❌ All beds are occupied');
            recommendations.push('Check if beds need to be released or more beds need initialization');
        }
        
        if (totalAdmissions === 0 && completedTransactions > 0) {
            issues.push('❌ CRITICAL: Admissions not being created from M-Pesa callbacks');
            recommendations.push('Check M-Pesa callback handler in backend/services/mpesaService.js');
            recommendations.push('Verify callback is being received successfully');
        }
        
        if (admissionErrors.length > 0) {
            issues.push(`❌ ${admissionErrors.length} admission creation errors`);
            recommendations.push('Review error logs above');
        }
        
        if (issues.length === 0) {
            console.log('✅ System appears to be functioning correctly');
            console.log('   If patients still see no admissions:');
            console.log('   1. Verify payment flow is completing');
            console.log('   2. Check browser console for frontend errors');
            console.log('   3. Verify admission-status.html is calling correct API endpoint');
        } else {
            console.log('\nISSUES FOUND:');
            issues.forEach(issue => console.log(`  ${issue}`));
            
            console.log('\nRECOMMENDED ACTIONS:');
            recommendations.forEach((rec, i) => console.log(`  ${i + 1}. ${rec}`));
        }
        
        console.log('\n' + '='.repeat(80));
        console.log('END DIAGNOSTIC');
        console.log('='.repeat(80) + '\n');
        
    } catch (error) {
        console.error('\n❌ DIAGNOSTIC ERROR:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

// Run diagnostic
if (require.main === module) {
    diagnoseAdmissionsIssue()
        .then(() => process.exit(0))
        .catch(error => {
            console.error('Fatal error:', error);
            process.exit(1);
        });
}

module.exports = { diagnoseAdmissionsIssue };
