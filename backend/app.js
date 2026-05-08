// Main Application File
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

// === ENVIRONMENT CONFIGURATION AUDIT ===
console.log("=== ENVIRONMENT CONFIGURATION AUDIT ===");
console.log("1. MPESA_CALLBACK_URL:", process.env.MPESA_CALLBACK_URL);
console.log("2. CALLBACK_URL (alt):", process.env.CALLBACK_URL);
console.log("3. NODE_ENV:", process.env.NODE_ENV);
console.log("4. PORT:", process.env.PORT);
console.log("5. MPESA_ENVIRONMENT:", process.env.MPESA_ENVIRONMENT);
console.log("=== END ENVIRONMENT AUDIT ===");

// Import routes
const authRoutes = require('./routes/auth');
const appointmentRoutes = require('./routes/appointments');
const patientRoutes = require('./routes/patient');
const mpesaRoutes = require('./routes/mpesa');
const admissionRoutes = require('./routes/admissions');
const dischargeRoutes = require('./routes/discharge');
const doctorRoutes = require('./routes/doctor');
const adminRoutes = require('./routes/admin');
const doctorPatientsRoutes = require('./routes/doctor-patients');
const bedRoutes = require('./routes/beds');

// Import database connection
const { connectToDatabase } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 9000;

// Middleware
app.use(cors({
    origin: ['http://localhost:9000', 'http://127.0.0.1:9000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));
// Raw body parser for M-Pesa callbacks - only for callback endpoint
app.use('/api/mpesa/callback', (req, res, next) => {
    if (req.method === 'POST') {
        let rawBody = '';
        req.on('data', chunk => {
            rawBody += chunk.toString();
        });
        req.on('end', () => {
            req.rawBody = rawBody;
            try {
                req.body = JSON.parse(rawBody);
                console.log('=== CALLBACK MIDDLEWARE AUDIT ===');
                console.log('1. Raw body received:', rawBody);
                console.log('2. Parsed body:', JSON.stringify(req.body, null, 2));
                console.log('3. stkCallback:', req.body.Body?.stkCallback);
                console.log('=== END MIDDLEWARE AUDIT ===');
                next();
            } catch (error) {
                console.error('JSON parsing error in middleware:', error);
                console.log('Raw body received:', rawBody);
                // Set a default body structure for malformed JSON
                req.body = { Body: { stkCallback: null } };
                next();
            }
        });
    } else {
        next();
    }
});

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url} - ${new Date().toISOString()}`);
    
    // Debug: Log Doctor Portal file requests
    if (req.url.includes('/doctor/')) {
        console.log(`DOCTOR PORTAL DEBUG: ${req.method} ${req.url}`);
        if (req.url.includes('discharge.html')) {
            console.log('DISCHARGE PAGE REQUESTED');
        }
        if (req.url.includes('admissions.html')) {
            console.log('ADMISSIONS PAGE REQUESTED');
        }
    }
    next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/patients', doctorPatientsRoutes);
app.use('/api/mpesa', mpesaRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/discharge', dischargeRoutes);
app.use('/api/doctor', doctorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/beds', bedRoutes);

// Add missing dashboard routes
app.get('/api/admin/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/pages/admin/dashboard.html'));
});

// Handle old doctor dashboard route - redirect to appointments
app.get('/api/doctor/dashboard', (req, res) => {
    res.json({ 
        success: false, 
        message: 'Doctor dashboard has been moved',
        redirect: '/api/doctor/appointments'
    });
});

app.get('/pages/doctor/dashboard.html', (req, res) => {
    res.redirect('/pages/doctor/appointments.html');
});

app.get('/doctor/dashboard.html', (req, res) => {
    res.redirect('/doctor/appointments.html');
});

// Removed conflicting patient dashboard API redirect


app.get('/pages/patient/dashboard.html', (req, res) => {
    res.redirect('/pages/patient/my-appointments.html');
});

app.get('/patient/dashboard.html', (req, res) => {
    res.redirect('/patient/my-appointments.html');
});

// Alternative callback endpoint removed - was causing URL rewriting issues
// Safaricom should use the correct /api/mpesa/callback endpoint

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        environment: process.env.NODE_ENV || 'development'
    });
});

// Test database endpoint
app.get('/api/test-db', async (req, res) => {
    try {
        const { getDatabase } = require('./config/database');
        const db = getDatabase();
        const test = await db.collection('users').countDocuments();
        res.json({ success: true, message: 'Database connection working', userCount: test });
    } catch (error) {
        res.json({ success: false, message: 'Database error', error: error.message });
    }
});

// GET /api/beds/status - Get bed status for all wards (legacy endpoint, redirects to new system)
app.get('/api/beds/status', require('./middlewares/auth').authenticateToken, require('./middlewares/auth').authorizeRoles('admin', 'doctor'), async (req, res) => {
    try {
        // Use the new bed management system
        const { getAllBeds } = require('./controllers/bedController');
        return getAllBeds(req, res);
    } catch (error) {
        console.error('Get bed status error:', error);
        res.status(500).json({ success: false, message: 'Error loading bed status' });
    }
});

// GET /api/payments/pending - Get pending payments
app.get('/api/payments/pending', require('./middlewares/auth').authenticateToken, require('./middlewares/auth').authorizeRoles('admin'), async (req, res) => {
    try {
        const { getDatabase } = require('./config/database');
        const db = getDatabase();
        
        const pendingPayments = await db.collection('mpesa_transactions')
            .find({ 
                status: 'pending' 
            })
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, pending_payments: pendingPayments });
    } catch (error) {
        console.error('Get pending payments error:', error);
        res.status(500).json({ success: false, message: 'Error loading pending payments' });
    }
});


// Serve home.html as default page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/home.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Start server after database connection
async function startServer() {
    try {
        await connectToDatabase();
        app.listen(PORT, () => {
            console.log('MamaCare Hospital Management System running on port', PORT);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;
