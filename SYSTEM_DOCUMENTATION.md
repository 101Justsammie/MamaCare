# MamaCare Hospital System Documentation

## Overview
The MamaCare Hospital Management System is a comprehensive healthcare platform designed to streamline patient care workflows with integrated M-Pesa payment processing. The system serves three main user roles (Patient, Doctor, Admin) with role-specific interfaces and functionalities.

## Core Modules

### 1. Registration Module
**Purpose:** Patient registration and profile management
**Users:** Patient (self-registration), Admin (patient management)
**Key Features:**
- Patient self-registration with profile creation
- Admin patient management with search and filtering
- User role assignment and permissions
- Medical history tracking
- Contact information management

### 2. Appointment Booking Module
**Purpose:** Appointment scheduling and payment processing
**Users:** Patient (booking), Doctor (management), Admin (overview)
**Key Features:**
- Patient appointment booking with specialist selection
- Doctor appointment management and scheduling
- Real-time availability checking
- M-Pesa integration for payment processing
- Appointment confirmation and status tracking
- Calendar integration with availability display

### 3. Admissions Module
**Purpose:** Patient admission and ward management
**Users:** Doctor (admission), Admin (management), Patient (status viewing)
**Key Features:**
- Patient admission processing and bed assignment
- Ward and bed management (4 wards × 6 beds each = 24 total beds)
- Doctor admission workflow with patient assignment
- Real-time bed availability tracking
- Admission status monitoring and updates
- Patient admission history and discharge tracking

### 4. Discharge Module
**Purpose:** Patient discharge and bed management
**Users:** Doctor (discharge), Admin (management), Patient (record viewing)
**Key Features:**
- Patient discharge processing and record generation
- Doctor discharge workflow with completion tracking
- Automatic bed availability updates after discharge
- Discharge history and medical records
- Patient discharge status tracking

## User Roles and Access

### Patient Portal
**Navigation:** Dashboard, My Appointments, Book Appointment, Admission Status, Discharge Records, Logout
**Access:** Full self-service capabilities for appointment management and personal health tracking

### Doctor Portal
**Navigation:** Dashboard, Patient Information, Patient Appointments, Walk-in Registration, Admissions, Discharge Patients, Logout
**Access:** Clinical tools for patient management, admission control, and discharge processing

### Admin Portal
**Navigation:** Dashboard, Patients, Bed Management, Transactions, Reports, Logout
**Access:** System-wide oversight and management capabilities

## M-Pesa Integration

### Payment Workflow
1. **Normal Booking:** 25 KES via STK push
2. **Emergency Registration:** 35 KES via STK push
3. **Payment Confirmation:** Real-time status tracking
4. **Banner Notifications:** Success/failure alerts with auto-dismiss
5. **Automatic Admission:** Patient admitted after successful payment
6. **Transaction History:** Complete payment tracking and reporting

### Technical Specifications

### Frontend Technologies
- **HTML5/CSS3** with responsive design
- **JavaScript ES6+** for interactive functionality
- **Bootstrap 5** for UI components
- **Font Awesome 6** for icons and visual elements
- **Google Fonts** for professional typography

### Backend Requirements
- **RESTful API** endpoints for all modules
- **Database Integration** for patient and transaction data
- **Real-time Updates** for payment and admission status
- **Authentication System** with role-based access control
- **M-Pesa API Integration** for payment processing

### Key Workflows

#### Patient Registration → Appointment Booking → Payment → Admission
1. Patient registers and creates profile
2. Patient books appointment with preferred specialist
3. M-Pesa payment initiated (25 KES normal, 35 KES emergency)
4. Payment confirmation banner displays status
5. Patient automatically admitted to available bed
6. Appointment confirmed and added to calendar

#### Emergency Workflow (Walk-in Registration)
1. Patient arrives at hospital (emergency case)
2. Doctor registers patient manually
3. Emergency M-Pesa payment (35 KES)
4. Immediate bed assignment and admission
5. Payment confirmation and processing
6. Patient admitted and specialist assigned

#### Admission → Discharge → Bed Release
1. Doctor processes discharge for admitted patient
2. Discharge records generated and stored
3. Bed automatically marked as available
4. Patient discharge status updated in system
5. Payment and billing records updated

## Database Schema

### Core Tables
- **patients** - Patient information, medical history, admission records
- **appointments** - Appointment details, payment status, specialist assignments
- **admissions** - Current admissions, bed assignments, discharge records
- **transactions** - M-Pesa payments, status tracking, refund records
- **wards** - Ward information, bed counts, availability status
- **users** - User accounts, roles, permissions, authentication

### API Endpoints

### Authentication
- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - Patient registration
- `GET /api/auth/profile` - User profile retrieval
- `POST /api/auth/logout` - User session termination

### Patient Management
- `GET /api/patients` - List all patients
- `POST /api/patients` - Create new patient
- `GET /api/patients/:id` - Get patient details
- `PUT /api/patients/:id` - Update patient information
- `DELETE /api/patients/:id` - Delete patient record

### Appointment Management
- `GET /api/appointments` - List appointments
- `POST /api/appointments` - Create appointment
- `GET /api/appointments/:id` - Get appointment details
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Cancel appointment

### Admission Management
- `GET /api/admissions` - List current admissions
- `POST /api/admissions` - Create new admission
- `GET /api/admissions/:id` - Get admission details
- `PUT /api/admissions/:id` - Update admission status
- `POST /api/admissions/:id/discharge` - Process discharge

### Transaction Management
- `GET /api/transactions` - List all transactions
- `POST /api/transactions` - Create transaction record
- `GET /api/transactions/:id` - Get transaction details
- `POST /api/mpesa/payment` - Initiate M-Pesa STK push
- `POST /api/mpesa/confirm` - Confirm payment status

### Ward Management
- `GET /api/wards` - List all wards
- `GET /api/wards/:id` - Get ward details
- `GET /api/wards/:id/beds` - Get ward beds
- `PUT /api/wards/:id/beds/:bedId` - Update bed status

## Implementation Guidelines

### Security Requirements
- **HTTPS Required:** All API endpoints must use HTTPS
- **Authentication:** JWT tokens for session management
- **Input Validation:** All inputs must be validated and sanitized
- **Rate Limiting:** API calls should be properly rate-limited
- **Error Handling:** Consistent error responses with proper HTTP status codes
- **Data Encryption:** Sensitive data must be encrypted at rest

### Performance Requirements
- **Response Time:** API responses under 200ms
- **Database Optimization:** Indexed queries for fast data retrieval
- **Caching Strategy:** Appropriate caching for frequently accessed data
- **Mobile Support:** Responsive design for mobile devices
- **Accessibility:** WCAG 2.1 AA compliance for all interfaces

### Testing Requirements
- **Unit Tests:** Comprehensive test coverage for all modules
- **Integration Tests:** End-to-end workflow testing
- **Load Testing:** Performance testing under realistic load
- **Security Testing:** Penetration testing for vulnerabilities
- **User Acceptance:** Beta testing with real user feedback

## Development Standards

### Code Quality
- **Clean Code:** Well-commented, maintainable codebase
- **Version Control:** Git-based version control with proper branching
- **Documentation:** Comprehensive API documentation
- **Code Reviews:** Peer review process for all changes
- **Testing:** Continuous integration and deployment testing

### Deployment
- **Environment:** Staging server for testing before production
- **CI/CD Pipeline:** Automated testing and deployment
- **Monitoring:** Application performance and error tracking
- **Backup Strategy:** Regular database and file system backups
- **Rollback Plan:** Quick rollback capability for critical issues

## Support and Maintenance

### User Support
- **Help System:** Comprehensive documentation and FAQ
- **Contact Methods:** Multiple support channels
- **Training Materials:** User guides and video tutorials
- **Community Forum:** User discussion and feedback platform
- **Bug Reporting:** Structured bug reporting and tracking system

### Future Enhancements
- **Mobile App:** Native mobile applications for all user roles
- **Telemedicine Integration:** Video consultation capabilities
- **Analytics Dashboard:** Advanced reporting and insights
- **AI Integration:** Smart appointment scheduling and patient triage
- **Blockchain:** Secure medical record management
- **IoT Integration:** Smart hospital equipment monitoring

---

## Quick Reference

### M-Pesa Payment Flow
```
Patient Books Appointment → M-Pesa Payment (25/35 KES) → STK Push → Payment Confirmation → Auto-Admission
```

### Bed Management
```
4 Wards × 6 Beds = 24 Total Beds
Ward A: Beds 1-6, Ward B: Beds 7-12, etc.
Real-time availability tracking and automatic updates
```

### User Journey
```
Patient Registration → Appointment Booking → Payment → Admission → Care → Discharge
```

---

This document serves as the complete technical reference for implementing and maintaining the MamaCare Hospital Management System.
