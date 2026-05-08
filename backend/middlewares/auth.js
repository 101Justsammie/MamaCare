// Authentication Middleware
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'mamacare_secret_key_2024';

// Token blacklist (in production, use Redis or database)
const tokenBlacklist = new Set();

// Authentication middleware with enhanced security
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'No token provided' });
    }

    // Check token format
    if (token.length < 10) {
        return res.status(401).json({ success: false, message: 'Invalid token format' });
    }

    // Check if token is blacklisted
    if (tokenBlacklist.has(token)) {
        return res.status(401).json({ success: false, message: 'Token has been revoked' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            let message = 'Invalid token';
            if (err.name === 'TokenExpiredError') {
                message = 'Token expired';
            } else if (err.name === 'JsonWebTokenError') {
                message = 'Malformed token';
            }
            return res.status(403).json({ success: false, message });
        }

        // Validate user payload
        if (!user.user_id || !user.role) {
            return res.status(403).json({ success: false, message: 'Invalid token payload' });
        }

        req.user = user;
        req.token = token;
        next();
    });
}

// Revoke token (for logout)
function revokeToken(token) {
    tokenBlacklist.add(token);
    // In production, store in database with expiry
}

// Role-based authorization middleware
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ 
                success: false, 
                message: `Insufficient permissions. Required roles: ${allowedRoles.join(', ')}. Your role: ${req.user.role}` 
            });
        }
        next();
    };
}

module.exports = {
    authenticateToken,
    authorizeRoles,
    revokeToken,
    JWT_SECRET
};
