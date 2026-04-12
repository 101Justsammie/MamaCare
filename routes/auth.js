const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { createSendToken, authenticate } = require('../middleware/auth');
const { catchAsync, AppError } = require('../middleware/errorHandler');
const { logUserAction, logSecurityEvent } = require('../utils/logger');
const { validationRules, handleValidationErrors } = require('../middleware/validation');
const crypto = require('crypto');

// Generate verification token
const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Register new user
router.post('/register', validationRules.userRegistration, handleValidationErrors, catchAsync(async (req, res, next) => {
  const { firstName, lastName, email, phone, password, role, ...additionalFields } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email }, { phone }]
  });

  if (existingUser) {
    const field = existingUser.email === email ? 'email' : 'phone';
    return next(new AppError(`User with this ${field} already exists`, 400));
  }

  // Create user
  const userData = {
    firstName,
    lastName,
    email,
    phone,
    password,
    role: role || 'patient'
  };

  // Add role-specific fields
  if (role === 'patient') {
    userData.dateOfBirth = additionalFields.dateOfBirth;
    userData.idNumber = additionalFields.idNumber;
    userData.nextOfKin = additionalFields.nextOfKin;
  } else if (role === 'provider') {
    userData.specialization = additionalFields.specialization;
    userData.licenseNumber = additionalFields.licenseNumber;
    userData.department = additionalFields.department;
  }

  const user = new User(userData);
  
  await user.save();

  logUserAction(user._id, 'USER_REGISTERED', {
    email: user.email,
    phone: user.phone,
    role: user.role
  });

  // Send token response (no email verification required)
  createSendToken(user, 201, res, 'User registered successfully.');
}));

// Login user
router.post('/login', validationRules.userLogin, handleValidationErrors, catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  // Check if email and password exist
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  // Find user and include password
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    logSecurityEvent('LOGIN_FAILED', {
      email,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    return next(new AppError('Incorrect email or password', 401));
  }

  // Check if user is active
  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Please contact support.', 401));
  }

  logUserAction(user._id, 'USER_LOGIN', {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Send token response
  createSendToken(user, 200, res, 'Login successful');
}));

// Logout user
router.post('/logout', (req, res) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });
  
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

// Forgot password
router.post('/forgot-password', catchAsync(async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    return next(new AppError('There is no user with that email address', 404));
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  await user.save();

  // Send reset email - DISABLED
  const resetURL = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
  console.log(`Password reset link for ${user.email}: ${resetURL}`);
  // In production, you would implement your preferred notification method here

  logSecurityEvent('PASSWORD_RESET_REQUESTED', {
    userId: user._id,
    email: user.email
  });

  res.status(200).json({
    success: true,
    message: 'Password reset token sent to email'
  });
}));

// Reset password
router.post('/reset-password/:token', catchAsync(async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  // Hash token and find user
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    return next(new AppError('Token is invalid or has expired', 400));
  }

  // Set new password
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  logSecurityEvent('PASSWORD_RESET_COMPLETED', {
    userId: user._id
  });

  // Send confirmation email - DISABLED
  console.log(`Password reset successful for ${user.email}`);
  // In production, you would implement your preferred notification method here

  createSendToken(user, 200, res, 'Password reset successful');
}));

// Get current user
router.get('/me', authenticate, catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id);
  
  res.status(200).json({
    success: true,
    data: {
      user: user.getPublicProfile()
    }
  });
}));

// Update current user
router.patch('/me', authenticate, catchAsync(async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'profilePicture'];
  const updateData = {};

  // Only allow specific fields to be updated
  Object.keys(req.body).forEach(key => {
    if (allowedFields.includes(key)) {
      updateData[key] = req.body[key];
    }
  });

  // If updating phone, check if it's already in use
  if (updateData.phone) {
    const existingUser = await User.findOne({
      phone: updateData.phone,
      _id: { $ne: req.user.id }
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Phone number already in use'
      });
    }
  }

  const user = await User.findByIdAndUpdate(req.user.id, updateData, {
    new: true,
    runValidators: true
  });

  logUserAction(user._id, 'PROFILE_UPDATED', updateData);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: user.getPublicProfile()
    }
  });
}));

// Change password
router.patch('/change-password', authenticate, catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError('Please provide current and new password', 400));
  }

  // Get user with password
  const user = await User.findById(req.user.id).select('+password');

  // Check current password
  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect', 400));
  }

  // Update password
  user.password = newPassword;
  await user.save();

  logSecurityEvent('PASSWORD_CHANGED', {
    userId: user._id
  });

  res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
}));

// Deactivate account
router.patch('/deactivate', authenticate, catchAsync(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, {
    isActive: false
  }, {
    new: true
  });

  logUserAction(user._id, 'ACCOUNT_DEACTIVATED');

  res.status(200).json({
    success: true,
    message: 'Account deactivated successfully'
  });
}));

module.exports = router;
