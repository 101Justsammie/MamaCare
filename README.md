# MamaCare V2 - Complete Maternal Health Management System

A comprehensive, fully-functional maternal health management system built with Node.js, Express, MongoDB, and integrated M-Pesa payments. This system provides complete healthcare management for patients, providers, and administrators.

## 🌟 Features

### 🏥 Core Healthcare Features
- **Smart Appointment Booking** - Real-time scheduling with conflict detection
- **M-Pesa Payment Integration** - Secure mobile payments with Daraja API
- **Patient Management** - Complete patient records and medical history
- **Provider Dashboard** - Healthcare provider tools and patient management
- **Admin Dashboard** - System administration and analytics
- **Admission System** - Patient admissions, bed management, and discharge
- **Medical Records** - Secure, HIPAA-compliant medical data storage

### 💳 Payment Features
- **M-Pesa STK Push** - Instant mobile payments
- **Payment Tracking** - Real-time payment status updates
- **Automatic Refunds** - Cancelled appointment refunds
- **Payment History** - Complete transaction records
- **Revenue Analytics** - Financial reporting and insights

### 🔐 Security & Compliance
- **JWT Authentication** - Secure user authentication
- **Role-Based Access Control** - Patient, Provider, Admin roles
- **Data Encryption** - Sensitive data protection
- **HIPAA Compliance** - Medical data privacy standards
- **Rate Limiting** - API protection against abuse
- **Input Validation** - Comprehensive data validation

### 📱 User Experience
- **Responsive Design** - Works on all devices
- **Real-time Updates** - Live dashboard updates
- **Email Notifications** - Automated appointment reminders
- **SMS Alerts** - Text message notifications
- **Modern UI/UX** - Professional medical interface

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MongoDB 4.4+
- M-Pesa Daraja API credentials
- Email service (SMTP) credentials

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd mamacare-v2
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment setup**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start MongoDB**
```bash
# Make sure MongoDB is running on localhost:27017
mongod
```

5. **Start the application**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

6. **Access the application**
- Frontend: http://localhost:3000
- API Health Check: http://localhost:3000/api/health

## 📋 Environment Configuration

### Required Environment Variables

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/mamacare_v2

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

# M-Pesa
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=174379

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### Optional Environment Variables

```bash
# SMS (Twilio)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token

# Redis (for caching)
REDIS_URL=redis://localhost:6379

# Logging
LOG_LEVEL=info
```

## 🏗️ Architecture

### Backend (Node.js/Express)
- **RESTful API** - Clean, documented endpoints
- **Middleware** - Authentication, validation, error handling
- **Database Models** - Mongoose schemas with validation
- **Services** - Business logic separation
- **Utilities** - Helper functions and tools

### Frontend (Vanilla JavaScript)
- **Modular Architecture** - Component-based structure
- **Service Layer** - API communication
- **State Management** - Client-side state handling
- **Responsive Design** - Mobile-first approach

### Database (MongoDB)
- **User Management** - Patients, Providers, Admins
- **Appointments** - Scheduling and management
- **Payments** - Transaction records
- **Admissions** - Patient admissions
- **Medical Records** - Secure health data

## 📚 API Documentation

### Authentication Endpoints
```
POST /api/auth/register     - User registration
POST /api/auth/login        - User login
POST /api/auth/logout       - User logout
GET  /api/auth/me           - Get current user
```

### Appointment Endpoints
```
GET    /api/appointments                    - Get appointments
POST   /api/appointments                    - Create appointment
GET    /api/appointments/:id                - Get appointment details
PATCH  /api/appointments/:id/cancel         - Cancel appointment
PATCH  /api/appointments/:id/checkin        - Check-in to appointment
```

### Payment Endpoints
```
POST /api/mpesa/stk-push        - Initiate M-Pesa payment
GET  /api/mpesa/status/:id      - Check payment status
GET  /api/mpesa/history        - Get payment history
POST /api/mpesa/callback        - M-Pesa callback endpoint
```

### Dashboard Endpoints
```
GET /api/dashboard/patient      - Patient dashboard data
GET /api/dashboard/provider     - Provider dashboard data
GET /api/dashboard/admin        - Admin dashboard data
```

## 🎯 User Roles & Permissions

### Patient
- Book and manage appointments
- Make payments via M-Pesa
- View medical history
- Update profile information

### Provider
- Manage patient appointments
- View patient records
- Admit and discharge patients
- Access provider analytics

### Administrator
- Manage all users
- System configuration
- View comprehensive analytics
- Manage admissions and payments

## 💰 M-Pesa Integration

### Setup Requirements
1. **Daraja API Account** - Register at https://developer.safaricom.co.ke
2. **Test Credentials** - Use sandbox for development
3. **Callback URL** - Configure for payment notifications
4. **Security Credentials** - Generate for production

### Payment Flow
1. User initiates payment for appointment
2. System sends STK push to user's phone
3. User enters M-Pesa PIN to confirm
4. M-Pesa sends callback to system
5. Payment status updated in real-time
6. Appointment confirmed upon successful payment

## 🔧 Development

### Project Structure
```
mamacare-v2/
├── config/           # Database configuration
├── middleware/       # Express middleware
├── models/          # Mongoose models
├── routes/          # API routes
├── public/          # Frontend assets
├── utils/           # Utility functions
├── logs/            # Application logs
├── server.js        # Application entry point
└── package.json     # Dependencies
```

### Running Tests
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- auth.test.js
```

### Code Style
- ESLint for JavaScript linting
- Prettier for code formatting
- Conventional commits for git messages

## 🚀 Deployment

### Production Setup
1. **Environment Variables** - Configure production .env
2. **Database** - Set up production MongoDB
3. **SSL Certificate** - Configure HTTPS
4. **Process Manager** - Use PM2 for production
5. **Monitoring** - Set up logging and monitoring

### Docker Deployment
```bash
# Build Docker image
docker build -t mamacare-v2 .

# Run container
docker run -p 3000:3000 mamacare-v2
```

### PM2 Deployment
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name "mamacare-v2"

# Monitor
pm2 monit
```

## 🔒 Security Considerations

- **Data Encryption** - All sensitive data encrypted at rest
- **API Security** - Rate limiting, input validation, CORS
- **Authentication** - JWT tokens with expiration
- **HIPAA Compliance** - Medical data protection standards
- **Audit Logs** - Complete activity logging
- **Backup Strategy** - Regular database backups

## 📊 Monitoring & Analytics

### Health Checks
- `/api/health` - Application health
- `/api/health/db` - Database connectivity
- System metrics and performance monitoring

### Logging
- Structured logging with Winston
- Error tracking and reporting
- Audit trails for all actions

### Analytics
- User engagement metrics
- Appointment statistics
- Payment analytics
- System performance metrics

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [API Docs](/docs/api.md)
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Email**: support@mamacare.com
- **Phone**: +254-XXX-XXXXXX

## 🙏 Acknowledgments

- M-Pesa Daraja API for payment integration
- MongoDB for robust data storage
- Express.js for backend framework
- Bootstrap and Font Awesome for UI components
- All contributors and testers

---

**Built with ❤️ for better maternal healthcare in Kenya**
