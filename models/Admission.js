const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema({
  admissionNumber: {
    type: String,
    required: true,
    unique: true,
    default: function() {
      return `ADM${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    }
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admittingDoctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admissionDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  dischargeDate: {
    type: Date,
    default: null
  },
  expectedDischargeDate: {
    type: Date,
    required: true
  },
  ward: {
    type: String,
    required: true,
    enum: ['maternity', 'general', 'icu', 'private', 'semi-private']
  },
  bedNumber: {
    type: String,
    required: true
  },
  admissionType: {
    type: String,
    required: true,
    enum: ['emergency', 'planned', 'transfer']
  },
  diagnosis: {
    primary: {
      type: String,
      required: true,
      maxlength: [500, 'Primary diagnosis cannot exceed 500 characters']
    },
    secondary: [{
      type: String,
      maxlength: [500, 'Secondary diagnosis cannot exceed 500 characters']
    }]
  },
  pregnancyDetails: {
    gestationalAge: {
      type: Number,
      min: 0,
      max: 42
    },
    expectedDeliveryDate: Date,
    parity: {
      gravida: Number,
      para: Number,
      living: Number,
      abortus: Number
    },
    complications: [{
      type: String,
      enum: ['hypertension', 'diabetes', 'anemia', 'infection', 'bleeding', 'other']
    }],
    riskFactors: [{
      type: String,
      enum: ['advanced_maternal_age', 'obesity', 'smoking', 'alcohol', 'previous_cesarean', 'multiple_gestation', 'other']
    }]
  },
  vitalSigns: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    heartRate: Number,
    temperature: Number,
    respiratoryRate: Number,
    oxygenSaturation: Number,
    fetalHeartRate: Number,
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  medications: [{
    name: {
      type: String,
      required: true
    },
    dosage: {
      type: String,
      required: true
    },
    frequency: {
      type: String,
      required: true
    },
    route: {
      type: String,
      enum: ['oral', 'iv', 'im', 'topical', 'other'],
      default: 'oral'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: Date,
    prescribedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    notes: String
  }],
  procedures: [{
    name: {
      type: String,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    assistant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    anesthesia: {
      type: String,
      enum: ['general', 'spinal', 'epidural', 'local', 'none']
    },
    complications: [String],
    notes: String,
    outcome: String
  }],
  notes: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['nursing', 'doctor', 'progress', 'discharge', 'family'],
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: [2000, 'Note content cannot exceed 2000 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  }],
  status: {
    type: String,
    enum: ['admitted', 'under_observation', 'stable', 'critical', 'discharged', 'transferred'],
    default: 'admitted'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'insurance', 'disputed'],
    default: 'pending'
  },
  totalCost: {
    type: Number,
    default: 0,
    min: 0
  },
  amountPaid: {
    type: Number,
    default: 0,
    min: 0
  },
  insuranceInfo: {
    provider: String,
    policyNumber: String,
    authorizationCode: String,
    coverageLimit: Number,
    deductible: Number
  },
  dischargeSummary: {
    dischargeCondition: String,
    finalDiagnosis: String,
    treatmentSummary: String,
    medicationsOnDischarge: [{
      medication: String,
      dosage: String,
      frequency: String,
      duration: String
    }],
    followUpInstructions: String,
    followUpDate: Date,
    restrictions: [String],
    attendingPhysician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  dischargeReason: {
    type: String,
    enum: ['recovered', 'improved', 'transferred', 'against_medical_advice', 'death']
  },
  babyDetails: [{
    babyName: {
      type: String,
      required: true
    },
    motherName: {
      type: String,
      required: true
    },
    birthWeight: {
      type: Number,
      required: true
    },
    birthLength: Number,
    apgarScore: {
      oneMinute: Number,
      fiveMinute: Number
    },
    gender: {
      type: String,
      enum: ['male', 'female'],
      required: true
    },
    birthTime: Date,
    deliveryMethod: {
      type: String,
      enum: ['normal', 'cesarean', 'vacuum', 'forceps']
    },
    complications: [String],
    condition: {
      type: String,
      enum: ['healthy', 'observation', 'nicu', 'critical']
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for length of stay
admissionSchema.virtual('lengthOfStay').get(function() {
  const discharge = this.dischargeDate || new Date();
  return Math.ceil((discharge - this.admissionDate) / (1000 * 60 * 60 * 24));
});

// Virtual for outstanding balance
admissionSchema.virtual('outstandingBalance').get(function() {
  return this.totalCost - this.amountPaid;
});

// Virtual for formatted admission number
admissionSchema.virtual('formattedAdmissionNumber').get(function() {
  return this.admissionNumber.replace(/^ADM/, 'ADM-');
});

// Index for efficient queries
admissionSchema.index({ patientId: 1 });
admissionSchema.index({ admittingDoctorId: 1 });
admissionSchema.index({ admissionDate: -1 });
admissionSchema.index({ status: 1 });
admissionSchema.index({ ward: 1, bedNumber: 1 });

// Pre-save middleware to validate bed availability
admissionSchema.pre('save', async function(next) {
  if (this.isNew && this.status !== 'discharged') {
    try {
      const conflictingAdmission = await this.constructor.findOne({
        _id: { $ne: this._id },
        ward: this.ward,
        bedNumber: this.bedNumber,
        status: { $in: ['admitted', 'under_observation', 'stable', 'critical'] }
      });
      
      if (conflictingAdmission) {
        const error = new Error(`Bed ${this.bedNumber} in ${this.ward} ward is already occupied`);
        error.name = 'ValidationError';
        return next(error);
      }
      
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

// Static method to get ward statistics
admissionSchema.statics.getWardStats = async function() {
  const stats = await this.aggregate([
    {
      $match: {
        status: { $in: ['admitted', 'under_observation', 'stable', 'critical'] }
      }
    },
    {
      $group: {
        _id: '$ward',
        count: { $sum: 1 },
        beds: { $addToSet: '$bedNumber' }
      }
    },
    {
      $project: {
        ward: '$_id',
        occupied: '$count',
        availableBeds: {
          $size: {
            $filter: {
              input: ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'],
              cond: { $not: { $in: ['$$this', '$beds'] } }
            }
          }
        }
      }
    }
  ]);
  
  return stats;
};

// Static method to get admission statistics
admissionSchema.statics.getAdmissionStats = async function(startDate, endDate) {
  const matchCondition = {
    admissionDate: {
      $gte: startDate,
      $lte: endDate
    }
  };
  
  const stats = await this.aggregate([
    { $match: matchCondition },
    {
      $group: {
        _id: null,
        totalAdmissions: { $sum: 1 },
        averageLengthOfStay: { $avg: { $divide: [{ $subtract: ['$dischargeDate', '$admissionDate'] }, 1000 * 60 * 60 * 24] } },
        totalRevenue: { $sum: '$amountPaid' },
        admissionsByType: {
          $push: {
            type: '$admissionType',
            count: 1
          }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalAdmissions: 0,
    averageLengthOfStay: 0,
    totalRevenue: 0,
    admissionsByType: []
  };
};

module.exports = mongoose.model('Admission', admissionSchema);
