const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { catchAsync } = require('../middleware/errorHandler');
const { validationRules, handleValidationErrors } = require('../middleware/validation');

// Get user profile
router.get('/profile', authenticate, catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id);
  
  res.status(200).json({
    success: true,
    data: {
      user: user.getPublicProfile()
    }
  });
}));

// Update user profile
router.patch('/profile', authenticate, catchAsync(async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'profilePicture'];
  const updateData = {};

  Object.keys(req.body).forEach(key => {
    if (allowedFields.includes(key)) {
      updateData[key] = req.body[key];
    }
  });

  const user = await User.findByIdAndUpdate(req.user.id, updateData, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: user.getPublicProfile()
    }
  });
}));

// Search users (for patient search in admissions)
router.get('/search', authenticate, authorize('provider', 'admin'), catchAsync(async (req, res) => {
  const { q } = req.query;
  
  if (!q || q.length < 2) {
    return res.status(200).json({
      success: true,
      data: []
    });
  }

  const users = await User.find({
    $and: [
      { role: 'patient' },
      { isActive: true },
      {
        $or: [
          { firstName: { $regex: q, $options: 'i' } },
          { lastName: { $regex: q, $options: 'i' } },
          { email: { $regex: q, $options: 'i' } },
          { phone: { $regex: q, $options: 'i' } }
        ]
      }
    ]
  })
  .select('firstName lastName email phone _id')
  .limit(10)
  .sort({ firstName: 1, lastName: 1 });

  res.status(200).json({
    success: true,
    data: users
  });
}));

// Get all users (admin only)
router.get('/', authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const { page = 1, limit = 10, role, status } = req.query;
  
  let filter = {};
  if (role) filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const users = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await User.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    }
  });
}));

// Get user by ID (admin only)
router.get('/:id', validationRules.mongoId, handleValidationErrors, authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { user }
  });
}));

// Update user (admin only)
router.patch('/:id', validationRules.mongoId, handleValidationErrors, authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  }).select('-password');

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user }
  });
}));

// Activate user (admin only)
router.patch('/:id/activate', validationRules.mongoId, handleValidationErrors, authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, {
    isActive: true
  }, { new: true }).select('-password');

  res.status(200).json({
    success: true,
    message: 'User activated successfully',
    data: { user }
  });
}));

// Deactivate user (admin only)
router.patch('/:id/deactivate', validationRules.mongoId, handleValidationErrors, authenticate, authorize('admin'), catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, {
    isActive: false
  }, { new: true }).select('-password');

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully',
    data: { user }
  });
}));

module.exports = router;
