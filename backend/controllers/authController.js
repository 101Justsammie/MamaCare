// Authentication Controller
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDatabase, ObjectId } = require('../config/database');
const { JWT_SECRET } = require('../middlewares/auth');

// Registration controller
const register = async (req, res) => {
    try {
        const { full_name, id_number, phone_number, email, password, role } = req.body;
        
        // Validate required fields
        if (!full_name || !id_number || !phone_number || !email || !password || !role) {
            return res.status(400).json({ success: false, message: 'All required fields must be provided' });
        }
        
        // Clean and validate phone number
        const cleanPhone = phone_number ? phone_number.trim().replace(/\s+/g, '') : '';
        
        // Validate phone number format
        if (!cleanPhone || cleanPhone === '') {
            return res.status(400).json({ success: false, message: 'Valid phone number is required' });
        }
        
        // Validate phone number format (Kenya format: 254XXXXXXXXX)
        if (!cleanPhone.match(/^254[0-9]{9}$/)) {
            return res.status(400).json({ success: false, message: 'Phone number must be in format: 254XXXXXXXXX' });
        }
        
        const db = getDatabase();
        if (!db) {
            return res.status(500).json({ success: false, message: 'Database not connected' });
        }
        
        // Check if user already exists (allow same phone for testing, prevent ID duplicates)
        const existingUser = await db.collection('users').findOne({
            id_number: id_number
        });
        
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists with this ID number' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create user
        const result = await db.collection('users').insertOne({
            full_name,
            id_number,
            phone: cleanPhone,
            email,
            password_hash: hashedPassword,
            role,
            created_at: new Date()
        });
        
        const user = {
            user_id: result.insertedId,
            full_name,
            id_number,
            phone_number: cleanPhone,
            email,
            role
        };
        
        const token = jwt.sign(user, JWT_SECRET, { expiresIn: '24h' });
        
        res.json({ success: true, message: 'Registration successful', token, user });
    } catch (error) {
        console.error('Registration error:', error);
        
        // Handle duplicate key error specifically (phone numbers allowed for testing)
        // Phone number duplicate check removed for testing purposes
        
        if (error.code === 11000 && error.keyPattern && error.keyPattern.email) {
            return res.status(400).json({ 
                success: false, 
                message: 'Email address already exists. Please use a different email.' 
            });
        }
        
        if (error.code === 11000 && error.keyPattern && error.keyPattern.id_number) {
            return res.status(400).json({ 
                success: false, 
                message: 'ID number already exists. Please use a different ID number.' 
            });
        }
        
        res.status(500).json({ success: false, message: 'Registration failed: ' + error.message });
    }
};

// Login controller
const login = async (req, res) => {
    try {
        const { identifier, password } = req.body;
        
                
        const db = getDatabase();
        
        // Find user by ID number, phone number, or email
        const user = await db.collection('users').findOne({
            $or: [
                { id_number: identifier }, 
                { phone: identifier },
                { email: identifier.toLowerCase().trim() }
            ]
        });
        
                
        if (!user) {
                        return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        const userData = {
            user_id: user._id,
            full_name: user.full_name,
            id_number: user.id_number,
            phone_number: user.phone,
            email: user.email,
            role: user.role
        };
        
        const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '24h' });
        
        res.json({ success: true, token, user: userData });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
};

module.exports = {
    register,
    login
};
