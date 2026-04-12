const express = require('express');
const router = express.Router();
const { logError } = require('../utils/logger');

// Log frontend errors
router.post('/error', async (req, res) => {
  try {
    const { message, stack, url, userAgent, timestamp, userId } = req.body;
    
    // Log the error with additional context
    logError(new Error(message), {
      stack,
      url,
      userAgent,
      timestamp,
      userId,
      source: 'frontend'
    });

    res.status(200).json({
      success: true,
      message: 'Error logged successfully'
    });
  } catch (error) {
    console.error('Failed to log frontend error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to log error'
    });
  }
});

module.exports = router;
