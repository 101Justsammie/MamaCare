// M-Pesa Routes
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');
const { processStkPush, processCallback } = require('../services/mpesaService');

// POST /api/mpesa/stkpush - Initiate M-Pesa STK Push
router.post('/stkpush', authenticateToken, processStkPush);

// POST /api/mpesa/callback - Process M-Pesa callback (no auth - M-Pesa server)
router.post('/callback', processCallback);

// GET /api/mpesa/transactions - Get all transactions (for admin)
router.get('/transactions', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    try {
        const { getDatabase, ObjectId } = require('../config/database');
        const db = getDatabase();
        
        const transactions = await db.collection('mpesa_transactions')
            .find({})
            .sort({ created_at: -1 })
            .toArray();
        
        res.json({ success: true, transactions });
    } catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({ success: false, message: 'Error loading transactions' });
    }
});

// GET /api/mpesa/verify/:transaction_id - Verify transaction status
router.get('/verify/:transaction_id', authenticateToken, async (req, res) => {
    try {
        const { getDatabase, ObjectId } = require('../config/database');
        const db = getDatabase();
        
        const transaction = await db.collection('mpesa_transactions').findOne({
            _id: new ObjectId(req.params.transaction_id)
        });
        
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        
        res.json({ 
            success: true, 
            transaction: {
                id: transaction._id,
                status: transaction.status,
                amount: transaction.amount,
                phone_number: transaction.phone_number,
                created_at: transaction.created_at
            }
        });
    } catch (error) {
        console.error('Transaction verification error:', error);
        res.status(500).json({ success: false, message: 'Error verifying transaction' });
    }
});

module.exports = router;
