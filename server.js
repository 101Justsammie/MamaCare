// ════════════════════════════════════════════════════════════════
//  server.js — MamaCare V2 Enhanced Server
//  Complete Maternal Health Management System
// ════════════════════════════════════════════════════════════════
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const compression = require('compression');

// Import configurations and routes
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const appointmentRoutes = require('./routes/appointments');
const paymentRoutes = require('./routes/payments');
const admissionRoutes = require('./routes/admissions');
const dischargeRoutes = require('./routes/discharge');
const userRoutes = require('./routes/users');
const dashboardRoutes = require('./routes/dashboard');
const mpesaRoutes = require('./routes/mpesa');
const medicalRecordsRoutes = require('./routes/medical-records');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { authenticate } = require('./middleware/auth');
const { logger } = require('./utils/logger');

// Connect to database (required for full functionality)
connectDB();

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.safaricom.co.ke"]
    }
  }
}));

// Compression middleware (60-80% response size reduction)
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// Stricter rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 auth requests per windowMs
  message: {
    error: 'Too many authentication attempts, please try again later.'
  },
  skipSuccessfulRequests: true
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Stricter rate limiting for M-Pesa endpoints
const mpesaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // limit each IP to 30 M-Pesa requests per windowMs
  message: {
    error: 'Too many M-Pesa requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/mpesa/', mpesaLimiter);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Set allowed origins based on environment
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002'
    ];
    
    // Add production URLs if in production
    if (process.env.NODE_ENV === 'production') {
      allowedOrigins.push(
        'https://mamacare.com',
        'https://www.mamacare.com',
        'https://api.mamacare.com'
      );
    }
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page'
  ],
  maxAge: 86400, // 24 hours
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
} else {
  app.use(morgan('dev'));
}

// Static files
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d',
  etag: true
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admissions', admissionRoutes);
app.use('/api/discharge', dischargeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/mpesa', mpesaRoutes);
app.use('/api/medical-records', medicalRecordsRoutes);
app.use('/api/logs', require('./routes/logs'));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const memUsage = process.memoryUsage();
    const dbState = mongoose.connection.readyState;
    const dbStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    // Check M-Pesa service availability
    let mpesaStatus = 'unknown';
    try {
      const mpesaService = require('./services/mpesaService');
      mpesaStatus = mpesaService.isConfigured() ? 'configured' : 'not_configured';
    } catch (error) {
      mpesaStatus = 'error';
    }

    const healthStatus = {
      success: true,
      message: 'MamaCare V2 API is running',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          used: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
          total: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
          external: Math.round(memUsage.external / 1024 / 1024) + 'MB',
          rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB'
        },
        cpu: process.cpuUsage()
      },
      database: {
        status: dbStates[dbState],
        connected: dbState === 1,
        host: mongoose.connection.host,
        name: mongoose.connection.name
      },
      services: {
        mpesa: {
          status: mpesaStatus,
          configured: mpesaStatus === 'configured'
        }
      },
      endpoints: {
        api: 'healthy',
        database: dbState === 1 ? 'healthy' : 'unhealthy'
      }
    };

    // Determine overall health
    const overallHealthy = dbState === 1 && mpesaStatus === 'configured';
    healthStatus.status = overallHealthy ? 'healthy' : 'degraded';
    healthStatus.statusCode = overallHealthy ? 200 : 503;

    res.status(healthStatus.statusCode).json(healthStatus);
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Health check failed',
      error: error.message,
      timestamp: new Date().toISOString(),
      status: 'unhealthy'
    });
  }
});

// Database health check
app.get('/api/health/db', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const state = mongoose.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };
    
    res.json({
      success: true,
      database: {
        status: states[state],
        connected: state === 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// M-Pesa callback endpoint (must be accessible without authentication)
app.post('/api/mpesa/callback', express.raw({ type: 'application/json' }), (req, res) => {
  // Forward to the mpesa routes handler
  req.body = JSON.parse(req.body);
  require('./routes/mpesa').handleCallback(req, res);
});

// Protected API routes (require authentication)
app.use('/api/protected', authenticate);

// Serve frontend for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  logger.error(`Unhandled Promise Rejection: ${err.message}`);
  // Close server & exit process
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  // Close server & exit process
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully');
  process.exit(0);
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    MamaCare V2 Server                      ║
║                 Maternal Health System                     ║
╠══════════════════════════════════════════════════════════════╣
║  🚀 Server running on: http://localhost:${PORT}              ║
║  📚 API Documentation: http://localhost:${PORT}/api/health  ║
║  🌍 Environment: ${process.env.NODE_ENV || 'development'}        ║
║  📅 Started: ${new Date().toLocaleString()}                ║
╚══════════════════════════════════════════════════════════════╝
  `);
  
  logger.info(`MamaCare V2 server started on port ${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please kill the process and try again.`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
    logger.error('Server startup error:', err);
    process.exit(1);
  }
});

module.exports = app;
