/**
 * Database Initialization Script
 * Initializes MamaCare with essential data (wards, beds, doctors, etc.)
 */

const { getDatabase } = require('../config/database');
const bcrypt = require('bcryptjs');

const initializeDatabase = async () => {
    try {
        const db = getDatabase();
        
        console.log('🏥 Starting MamaCare Database Initialization...\n');
        
        // ===== CREATE WARDS =====
        console.log('📍 Creating hospital wards...');
        const wards = [
            {
                ward_number: 'WARD-001',
                ward_name: 'Maternity Ward A',
                ward_type: 'maternity',
                total_beds: 10,
                location: 'Building A, Floor 2',
                description: 'Standard maternity ward for normal deliveries',
                is_active: true,
                created_at: new Date()
            },
            {
                ward_number: 'WARD-002',
                ward_name: 'Maternity Ward B',
                ward_type: 'maternity',
                total_beds: 8,
                location: 'Building A, Floor 2',
                description: 'High-risk pregnancy maternity ward',
                is_active: true,
                created_at: new Date()
            },
            {
                ward_number: 'WARD-003',
                ward_name: 'Pediatric Ward',
                ward_type: 'pediatric',
                total_beds: 6,
                location: 'Building B, Floor 1',
                description: 'Baby care and neonatal care',
                is_active: true,
                created_at: new Date()
            },
            {
                ward_number: 'WARD-004',
                ward_name: 'Emergency Ward',
                ward_type: 'emergency',
                total_beds: 4,
                location: 'Building A, Ground Floor',
                description: 'Emergency obstetric care',
                is_active: true,
                created_at: new Date()
            },
            {
                ward_number: 'WARD-005',
                ward_name: 'ICU Ward',
                ward_type: 'icu',
                total_beds: 3,
                location: 'Building C, Floor 3',
                description: 'Intensive care for critical cases',
                is_active: true,
                created_at: new Date()
            }
        ];
        
        // Clear existing wards
        await db.collection('wards').deleteMany({});
        const wardResult = await db.collection('wards').insertMany(wards);
        console.log(`✅ Created ${wardResult.insertedIds.length} wards\n`);
        
        // ===== CREATE BEDS FOR EACH WARD =====
        console.log('🛏️  Creating beds for all wards...');
        let totalBeds = 0;
        
        for (const ward of wards) {
            const beds = [];
            for (let i = 1; i <= ward.total_beds; i++) {
                beds.push({
                    ward_id: ward._id?.toString() || ward.ward_number,
                    ward_number: ward.ward_number,
                    bed_number: i.toString().padStart(2, '0'),
                    status: 'available',
                    bed_type: 'standard',
                    created_at: new Date()
                });
            }
            
            await db.collection('beds').insertMany(beds);
            totalBeds += beds.length;
        }
        console.log(`✅ Created ${totalBeds} beds\n`);
        
        // ===== CREATE DEMO DOCTORS =====
        console.log('👨‍⚕️  Creating demo doctors...');
        const hashedPassword = await bcrypt.hash('Doctor@2024', 10);
        
        const doctors = [
            {
                full_name: 'Dr. Jane Kariuki',
                id_number: '12345678',
                phone: '254712345678',
                email: 'jane.kariuki@mamacare.com',
                password_hash: hashedPassword,
                role: 'doctor',
                specialization: 'Obstetrics and Gynecology',
                license_number: 'MCK-2020-001',
                experience_years: 8,
                is_active: true,
                created_at: new Date()
            },
            {
                full_name: 'Dr. Samuel Kipchoge',
                id_number: '87654321',
                phone: '254712345679',
                email: 'samuel.kipchoge@mamacare.com',
                password_hash: hashedPassword,
                role: 'doctor',
                specialization: 'Maternal-Fetal Medicine',
                license_number: 'MCK-2019-002',
                experience_years: 12,
                is_active: true,
                created_at: new Date()
            },
            {
                full_name: 'Dr. Elizabeth Mwangi',
                id_number: '11223344',
                phone: '254712345680',
                email: 'elizabeth.mwangi@mamacare.com',
                password_hash: hashedPassword,
                role: 'doctor',
                specialization: 'Pediatrics',
                license_number: 'MCK-2021-003',
                experience_years: 6,
                is_active: true,
                created_at: new Date()
            }
        ];
        
        await db.collection('users').deleteMany({ role: 'doctor' });
        const doctorResult = await db.collection('users').insertMany(doctors);
        console.log(`✅ Created ${doctorResult.insertedIds.length} demo doctors\n`);
        
        // ===== CREATE DEMO ADMIN =====
        console.log('👤 Creating admin user...');
        const adminPassword = await bcrypt.hash('Admin@2024', 10);
        
        const admin = {
            full_name: 'Admin User',
            id_number: '99999999',
            phone: '254712345681',
            email: 'admin@mamacare.com',
            password_hash: adminPassword,
            role: 'admin',
            is_active: true,
            created_at: new Date()
        };
        
        await db.collection('users').deleteMany({ role: 'admin' });
        await db.collection('users').insertOne(admin);
        console.log('✅ Created admin user\n');
        
        // ===== CREATE DEMO PATIENT =====
        console.log('👩 Creating demo patient...');
        const patientPassword = await bcrypt.hash('Patient@2024', 10);
        
        const patient = {
            full_name: 'Jane Wanjiru Mwangi',
            id_number: '44332211',
            phone: '254712345682',
            email: 'patient@example.com',
            password_hash: patientPassword,
            role: 'patient',
            is_active: true,
            created_at: new Date()
        };
        
        await db.collection('users').deleteMany({ role: 'patient', email: 'patient@example.com' });
        await db.collection('users').insertOne(patient);
        console.log('✅ Created demo patient\n');
        
        // ===== CREATE COLLECTION INDEXES =====
        console.log('📑 Creating database indexes for performance...');
        
        await db.collection('users').createIndex({ email: 1 }, { unique: true });
        // Phone number index without uniqueness constraint for testing purposes
        await db.collection('users').createIndex({ phone: 1 });
        await db.collection('users').createIndex({ id_number: 1 }, { unique: true });
        await db.collection('users').createIndex({ role: 1 });
        
        await db.collection('appointments').createIndex({ patient_id: 1 });
        await db.collection('appointments').createIndex({ appointment_date: 1 });
        await db.collection('appointments').createIndex({ payment_status: 1 });
        
        await db.collection('admissions').createIndex({ patient_id: 1 });
        await db.collection('admissions').createIndex({ ward_id: 1 });
        await db.collection('admissions').createIndex({ is_discharged: 1 });
        
        await db.collection('mpesa_transactions').createIndex({ phone_number: 1 });
        await db.collection('mpesa_transactions').createIndex({ status: 1 });
        await db.collection('mpesa_transactions').createIndex({ created_at: 1 });
        await db.collection('mpesa_transactions').createIndex({ checkout_request_id: 1 });
        
        await db.collection('beds').createIndex({ ward_id: 1 });
        await db.collection('beds').createIndex({ status: 1 });
        
        console.log('✅ Indexes created\n');
        
        // ===== SUMMARY =====
        console.log('========================================');
        console.log('✨ Database Initialization Complete! ✨');
        console.log('========================================\n');
        
        console.log('📊 Demo Credentials:');
        console.log('---');
        console.log('👨‍⚕️  Doctor:');
        console.log('   Email: jane.kariuki@mamacare.com');
        console.log('   Password: Doctor@2024\n');
        
        console.log('👤 Admin:');
        console.log('   Email: admin@mamacare.com');
        console.log('   Password: Admin@2024\n');
        
        console.log('👩 Patient:');
        console.log('   Email: patient@example.com');
        console.log('   Password: Patient@2024\n');
        
        console.log('---');
        console.log('🏥 Hospital Structure:');
        console.log(`   • Wards: ${wards.length}`);
        console.log(`   • Total Beds: ${totalBeds}`);
        console.log(`   • Doctors: ${doctors.length}`);
        console.log(`   • Admin: 1`);
        console.log(`   • Demo Patient: 1\n`);
        
        return true;
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        throw error;
    }
};

// Run initialization if this file is executed directly
if (require.main === module) {
    initializeDatabase()
        .then(() => {
            console.log('Database initialization successful!');
            process.exit(0);
        })
        .catch(error => {
            console.error('Database initialization failed:', error);
            process.exit(1);
        });
}

module.exports = { initializeDatabase };
