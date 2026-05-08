// Authentication Routes
const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');
const { 
    validatePatientRegistration, 
    validateLogin,
    rateLimit, 
    sanitizeInput 
} = require('../middlewares/validation');

// Apply input sanitization to all routes
router.use(sanitizeInput);

// Apply rate limiting to registration and login
router.post('/register', rateLimit(20, 60 * 1000)); // 20 registrations per minute (increased for testing)
router.post('/login', rateLimit(20, 60 * 1000)); // 20 login attempts per minute (increased for testing)

// POST /api/auth/register - Register new user
router.post('/register', validatePatientRegistration, register);

// POST /api/auth/login - Login user
router.post('/login', validateLogin, login);

// POST /api/auth/logout - Logout user
router.post('/logout', (req, res) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;
        const token = authHeader ? authHeader.substring(7) : null;
        
        if (token) {
            // Add token to blacklist (in-memory for now, can be upgraded to Redis/DB)
            if (!req.app.locals.tokenBlacklist) {
                req.app.locals.tokenBlacklist = new Set();
            }
            req.app.locals.tokenBlacklist.add(token);
        }
        
        res.json({ success: true, message: 'Logout successful' });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ success: false, message: 'Logout failed' });
    }
});

// POST /api/auth/refresh - Refresh authentication token
router.post('/refresh', (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const token = authHeader.substring(7);
        const jwt = require('jsonwebtoken');
        const { JWT_SECRET } = require('../middlewares/auth');
        
        // Verify the token
        jwt.verify(token, JWT_SECRET, (err, decoded) => {
            if (err) {
                return res.status(401).json({ success: false, message: 'Invalid or expired token' });
            }
            
            // Issue a new token
            const newToken = jwt.sign(
                {
                    user_id: decoded.user_id,
                    full_name: decoded.full_name,
                    id_number: decoded.id_number,
                    phone_number: decoded.phone_number,
                    email: decoded.email,
                    role: decoded.role
                },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            
            res.json({ 
                success: true, 
                token: newToken,
                message: 'Token refreshed successfully' 
            });
        });
    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(500).json({ success: false, message: 'Token refresh failed' });
    }
});

// POST /api/auth/verify - Verify token validity
router.post('/verify', (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }
        
        const token = authHeader.substring(7);
        
        // Simple token validation (in production, you'd verify JWT signature and expiration)
        if (token && token.length > 10) {
            res.json({ success: true, message: 'Token is valid' });
        } else {
            res.status(401).json({ success: false, message: 'Invalid token' });
        }
    } catch (error) {
        console.error('Token verification error:', error);
        res.status(500).json({ success: false, message: 'Token verification failed' });
    }
});

module.exports = router;
