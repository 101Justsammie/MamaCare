const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    default: function() {
      return `MP${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    }
  },
  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: [1, 'Amount must be at least 1 KES']
  },
  currency: {
    type: String,
    default: 'KES',
    uppercase: true
  },
  phoneNumber: {
    type: String,
    required: true,
    match: [/^(\+254|0)?[17]\d{8}$/, 'Please enter a valid Kenyan phone number']
  },
  mpesa: {
    merchantRequestId: String,
    checkoutRequestId: {
      type: String,
      unique: true,
      sparse: true
    },
    responseCode: String,
    responseDescription: String,
    customerMessage: String,
    mpesaReceiptNumber: String,
    transactionDate: String,
    resultCode: String,
    resultDesc: String
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['mpesa', 'cash', 'card', 'nhif'],
    default: 'mpesa'
  },
  paymentType: {
    type: String,
    enum: ['appointment_fee', 'consultation', 'procedure', 'medicine', 'admission'],
    default: 'appointment_fee'
  },
  description: {
    type: String,
    required: true,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  initiatedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  failedAt: {
    type: Date
  },
  failureReason: {
    type: String,
    maxlength: [500, 'Failure reason cannot exceed 500 characters']
  },
  refundAmount: {
    type: Number,
    min: 0
  },
  refundReason: {
    type: String,
    maxlength: [500, 'Refund reason cannot exceed 500 characters']
  },
  refundedAt: {
    type: Date
  },
  callbackReceived: {
    type: Boolean,
    default: false
  },
  retryCount: {
    type: Number,
    default: 0,
    max: 3
  },
  nextRetryAt: {
    type: Date
  },
  metadata: {
    source: String,
    userAgent: String,
    ipAddress: String,
    sessionId: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for formatted amount
paymentSchema.virtual('formattedAmount').get(function() {
  return `KES ${this.amount.toLocaleString()}`;
});

// Virtual for payment duration
paymentSchema.virtual('paymentDuration').get(function() {
  if (this.completedAt && this.initiatedAt) {
    return this.completedAt - this.initiatedAt;
  }
  return null;
});

// Index for efficient queries
paymentSchema.index({ appointmentId: 1 });
paymentSchema.index({ patientId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ phoneNumber: 1 });
paymentSchema.index({ initiatedAt: -1 });

// Pre-save middleware to validate refund amount
paymentSchema.pre('save', function(next) {
  if (this.refundAmount && this.refundAmount > this.amount) {
    const error = new Error('Refund amount cannot exceed original payment amount');
    error.name = 'ValidationError';
    return next(error);
  }
  next();
});

// Static method to get payment statistics
paymentSchema.statics.getPaymentStats = async function(startDate, endDate) {
  const matchCondition = {
    initiatedAt: {
      $gte: startDate,
      $lte: endDate
    }
  };
  
  const stats = await this.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);
  
  const result = {
    total: 0,
    totalAmount: 0,
    completed: 0,
    completedAmount: 0,
    failed: 0,
    failedAmount: 0,
    pending: 0,
    pendingAmount: 0
  };
  
  stats.forEach(stat => {
    result.total += stat.count;
    result.totalAmount += stat.totalAmount;
    
    if (stat._id === 'completed') {
      result.completed = stat.count;
      result.completedAmount = stat.totalAmount;
    } else if (stat._id === 'failed') {
      result.failed = stat.count;
      result.failedAmount = stat.totalAmount;
    } else if (stat._id === 'pending') {
      result.pending = stat.count;
      result.pendingAmount = stat.totalAmount;
    }
  });
  
  return result;
};

// Static method to get daily revenue
paymentSchema.statics.getDailyRevenue = async function(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);
  
  const dailyRevenue = await this.aggregate([
    {
      $match: {
        status: 'completed',
        completedAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$completedAt'
          }
        },
        revenue: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);
  
  return dailyRevenue;
};

// Method to mark as completed
paymentSchema.methods.markCompleted = async function(mpesaData) {
  this.status = 'completed';
  this.completedAt = new Date();
  this.callbackReceived = true;
  
  if (mpesaData) {
    this.mpesa = {
      ...this.mpesa,
      mpesaReceiptNumber: mpesaData.MpesaReceiptNumber,
      transactionDate: mpesaData.TransactionDate,
      resultCode: mpesaData.ResultCode,
      resultDesc: mpesaData.ResultDesc
    };
  }
  
  return await this.save();
};

// Method to mark as failed
paymentSchema.methods.markFailed = async function(reason) {
  this.status = 'failed';
  this.failedAt = new Date();
  this.failureReason = reason;
  this.callbackReceived = true;
  
  return await this.save();
};

// Method to schedule retry
paymentSchema.methods.scheduleRetry = function() {
  if (this.retryCount < 3) {
    this.retryCount += 1;
    const retryDelay = Math.pow(2, this.retryCount) * 60 * 1000; // Exponential backoff
    this.nextRetryAt = new Date(Date.now() + retryDelay);
    return this.save();
  }
  return Promise.resolve(this);
};

module.exports = mongoose.model('Payment', paymentSchema);
