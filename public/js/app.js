// ═══════════════════════════════════════════════════════════════════════════════
// MamaCare V2 - Enhanced Frontend Application
// Complete Maternal Health Management System
// ═══════════════════════════════════════════════════════════════════════════════

// Global Configuration
const CONFIG = {
  API_BASE_URL: window.location.origin + '/api',
  TOKEN_KEY: 'mamacare_token',
  USER_KEY: 'mamacare_user',
  APP_VERSION: '2.0.0'
};

// Global Error Handler
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  // Log error to server in production
  if (window.location.hostname !== 'localhost') {
    logErrorToServer(event.error);
  }
});

// Unhandled Promise Rejection Handler
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Log error to server in production
  if (window.location.hostname !== 'localhost') {
    logErrorToServer(event.reason);
  }
});

// Log errors to server
async function logErrorToServer(error) {
  try {
    const errorData = {
      message: error.message || error,
      stack: error.stack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      userId: localStorage.getItem(CONFIG.USER_KEY) ? JSON.parse(localStorage.getItem(CONFIG.USER_KEY)).id : null
    };

    await fetch(`${CONFIG.API_BASE_URL}/logs/error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(errorData)
    });
  } catch (logError) {
    console.error('Failed to log error to server:', logError);
  }
}

// Utility Functions
const Utils = {
  // Format currency
  formatCurrency: (amount, currency = 'KES') => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency
    }).format(amount);
  },

  // Format date
  formatDate: (date, options = {}) => {
    const defaultOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    return new Date(date).toLocaleDateString('en-KE', { ...defaultOptions, ...options });
  },

  // Format time
  formatTime: (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  },

  // Debounce function
  debounce: (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  // Show loading state
  showLoading: (element) => {
    if (element) {
      element.disabled = true;
      element.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Loading...';
    }
  },

  // Hide loading state
  hideLoading: (element, originalText) => {
    if (element) {
      element.disabled = false;
      element.innerHTML = originalText || element.dataset.originalText || 'Submit';
    }
  },

  // Show toast notification
  showToast: (message, type = 'info', duration = 5000) => {
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} fixed top-4 right-4 z-50 max-w-sm animate-pulse`;
    toast.innerHTML = `
      <div class="flex items-center">
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'} mr-2"></i>
        <span>${message}</span>
        <button class="ml-auto text-lg leading-none" onclick="this.parentElement.parentElement.remove()">&times;</button>
      </div>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.remove();
    }, duration);
  },

  // Validate phone number (Kenya)
  validatePhone: (phone) => {
    const regex = /^(\+254|0)?[17]\d{8}$/;
    return regex.test(phone);
  },

  // Validate email
  validateEmail: (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  },

  // Get URL parameters
  getUrlParams: () => {
    const params = {};
    window.location.search.substring(1).split('&').forEach(param => {
      const [key, value] = param.split('=');
      params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    });
    return params;
  }
};

// API Service
const API = {
  // Base request method
  request: async (endpoint, options = {}) => {
    const token = localStorage.getItem(CONFIG.TOKEN_KEY);
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    if (token) {
      defaultHeaders.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
        ...options,
        headers: { ...defaultHeaders, ...options.headers }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      Utils.showToast(error.message || 'Network error occurred', 'error');
      throw error;
    }
  },

  // HTTP methods
  get: (endpoint) => API.request(endpoint),
  post: (endpoint, data) => API.request(endpoint, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  put: (endpoint, data) => API.request(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  patch: (endpoint, data) => API.request(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(data)
  }),
  delete: (endpoint) => API.request(endpoint, {
    method: 'DELETE'
  })
};

// Authentication Service
const Auth = {
  // Login user
  login: async (email, password) => {
    try {
      const response = await API.post('/auth/login', { email, password });
      
      if (response.success) {
        localStorage.setItem(CONFIG.TOKEN_KEY, response.token);
        localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(response.data.user));
        
        Utils.showToast('Login successful!', 'success');
        
        // Redirect based on user role
        const user = response.data.user;
        if (user.role === 'patient') {
          window.location.href = '/pages/patient.html';
        } else if (user.role === 'provider') {
          window.location.href = '/pages/provider.html';
        } else if (user.role === 'admin') {
          window.location.href = '/pages/admin.html';
        }
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Register user
  register: async (userData) => {
    try {
      const response = await API.post('/auth/register', userData);
      
      if (response.success) {
        localStorage.setItem(CONFIG.TOKEN_KEY, response.token);
        localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(response.data.user));
        
        Utils.showToast('Registration successful! Please check your email for verification.', 'success');
        
        // Redirect based on user role
        const user = response.data.user;
        setTimeout(() => {
          if (user.role === 'patient') {
            window.location.href = '/pages/patient.html';
          } else if (user.role === 'provider') {
            window.location.href = '/pages/provider.html';
          } else if (user.role === 'admin') {
            window.location.href = '/pages/admin.html';
          }
        }, 2000);
      }
      
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Logout user
  logout: async () => {
    try {
      await API.post('/auth/logout');
    } catch (error) {
      // Continue with logout even if API call fails
    }
    
    localStorage.removeItem(CONFIG.TOKEN_KEY);
    localStorage.removeItem(CONFIG.USER_KEY);
    
    Utils.showToast('Logged out successfully', 'success');
    window.location.href = '/pages/login.html';
  },

  // Get current user
  getCurrentUser: () => {
    const userStr = localStorage.getItem(CONFIG.USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  },

  // Check if user is logged in
  isLoggedIn: () => {
    return !!localStorage.getItem(CONFIG.TOKEN_KEY);
  },

  // Get user role
  getUserRole: () => {
    const user = Auth.getCurrentUser();
    return user ? user.role : null;
  },

  // Check if user has specific role
  hasRole: (role) => {
    return Auth.getUserRole() === role;
  }
};

// Navigation Service
const Navigation = {
  // Update navigation based on auth state
  updateNav: () => {
    const user = Auth.getCurrentUser();
    const loginLinks = document.querySelectorAll('.nav-login');
    const dashboardLinks = document.querySelectorAll('.nav-dashboard');
    const userNameElements = document.querySelectorAll('.user-name');
    const userRoleElements = document.querySelectorAll('.user-role');

    if (user) {
      // Show dashboard links, hide login links
      loginLinks.forEach(link => link.style.display = 'none');
      dashboardLinks.forEach(link => link.style.display = 'block');
      
      // Update user name
      userNameElements.forEach(el => {
        el.textContent = user.firstName || user.name || 'User';
      });
      
      // Update user role
      userRoleElements.forEach(el => {
        el.textContent = user.role || 'User';
      });
    } else {
      // Show login links, hide dashboard links
      loginLinks.forEach(link => link.style.display = 'block');
      dashboardLinks.forEach(link => link.style.display = 'none');
    }
  },

  // Handle role-based navigation
  handleRoleBasedNav: () => {
    const user = Auth.getCurrentUser();
    if (!user) return;

    const roleBasedElements = {
      patient: document.querySelectorAll('.patient-only'),
      provider: document.querySelectorAll('.provider-only'),
      admin: document.querySelectorAll('.admin-only')
    };

    // Hide all role-based elements
    Object.values(roleBasedElements).forEach(elements => {
      elements.forEach(el => el.style.display = 'none');
    });

    // Show elements for current user role
    if (roleBasedElements[user.role]) {
      roleBasedElements[user.role].forEach(el => el.style.display = 'block');
    }
  }
};

// Form Service
const FormService = {
  // Validate form
  validate: (formElement) => {
    const inputs = formElement.querySelectorAll('input, select, textarea');
    let isValid = true;
    const errors = [];

    inputs.forEach(input => {
      const value = input.value.trim();
      const isRequired = input.hasAttribute('required');
      const type = input.type;
      const name = input.name;

      // Clear previous errors
      input.classList.remove('border-red-500');
      const errorElement = input.parentNode.querySelector('.form-error');
      if (errorElement) errorElement.remove();

      if (isRequired && !value) {
        errors.push(`${name} is required`);
        input.classList.add('border-red-500');
        isValid = false;
      }

      // Email validation
      if (type === 'email' && value && !Utils.validateEmail(value)) {
        errors.push('Please enter a valid email address');
        input.classList.add('border-red-500');
        isValid = false;
      }

      // Phone validation
      if (name === 'phone' && value && !Utils.validatePhone(value)) {
        errors.push('Please enter a valid Kenyan phone number');
        input.classList.add('border-red-500');
        isValid = false;
      }

      // Password validation
      if (name === 'password' && value && value.length < 6) {
        errors.push('Password must be at least 6 characters long');
        input.classList.add('border-red-500');
        isValid = false;
      }
    });

    return { isValid, errors };
  },

  // Show form errors
  showErrors: (formElement, errors) => {
    errors.forEach(error => {
      const errorElement = document.createElement('div');
      errorElement.className = 'form-error text-red-500 text-sm mt-1';
      errorElement.textContent = error;
      formElement.appendChild(errorElement);
    });
  },

  // Reset form
  reset: (formElement) => {
    formElement.reset();
    const inputs = formElement.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      input.classList.remove('border-red-500');
    });
    const errors = formElement.querySelectorAll('.form-error');
    errors.forEach(error => error.remove());
  }
};

// Appointment Service
const AppointmentService = {
  // Get available slots
  getAvailableSlots: async (providerId, date) => {
    try {
      const response = await API.get(`/appointments/available-slots/${providerId}/${date}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Book appointment
  bookAppointment: async (appointmentData) => {
    try {
      const response = await API.post('/appointments', appointmentData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get user appointments
  getUserAppointments: async (status = null) => {
    try {
      const url = status ? `/appointments/my-appointments?status=${status}` : '/appointments/my-appointments';
      const response = await API.get(url);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Cancel appointment
  cancelAppointment: async (appointmentId, reason) => {
    // Validate appointmentId before making API call
    if (!appointmentId || appointmentId === 'undefined' || appointmentId === 'null') {
      throw new Error('Invalid appointment ID');
    }
    
    try {
      const response = await API.patch(`/appointments/${appointmentId}/cancel`, {
        cancellationReason: reason
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Check in to appointment
  checkIn: async (appointmentId) => {
    // Validate appointmentId before making API call
    if (!appointmentId || appointmentId === 'undefined' || appointmentId === 'null') {
      throw new Error('Invalid appointment ID');
    }
    
    try {
      const response = await API.patch(`/appointments/${appointmentId}/checkin`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Payment Service
const PaymentService = {
  // Initiate M-Pesa payment
  initiatePayment: async (paymentData) => {
    try {
      const response = await API.post('/mpesa/stk-push', paymentData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Check payment status
  checkPaymentStatus: async (paymentId) => {
    try {
      const response = await API.get(`/mpesa/status/${paymentId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get payment history
  getPaymentHistory: async (status = null) => {
    try {
      const url = status ? `/mpesa/history?status=${status}` : '/mpesa/history';
      const response = await API.get(url);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Dashboard Service
const DashboardService = {
  // Load dashboard data
  loadDashboardData: async () => {
    try {
      const userRole = Auth.getUserRole();
      let endpoint = '/dashboard';
      
      if (userRole === 'patient') {
        endpoint = '/dashboard/patient';
      } else if (userRole === 'provider') {
        endpoint = '/dashboard/provider';
      } else if (userRole === 'admin') {
        endpoint = '/dashboard/admin';
      }

      const response = await API.get(endpoint);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update dashboard UI
  updateDashboard: (data) => {
    const userRole = Auth.getUserRole();
    
    if (userRole === 'patient') {
      updatePatientDashboard(data);
    } else if (userRole === 'provider') {
      updateProviderDashboard(data);
    } else if (userRole === 'admin') {
      updateAdminDashboard(data);
    }
  }
};

// Dashboard UI Updates
const updatePatientDashboard = (data) => {
  // Update patient stats
  const statsElements = {
    upcomingAppointments: document.querySelector('.stat-upcoming-appointments .stat-number'),
    completedAppointments: document.querySelector('.stat-completed-appointments .stat-number'),
    totalPayments: document.querySelector('.stat-total-payments .stat-number'),
    nextAppointment: document.querySelector('.stat-next-appointment .stat-label')
  };

  if (statsElements.upcomingAppointments) {
    statsElements.upcomingAppointments.textContent = data.stats?.upcomingAppointments || 0;
  }
  
  if (statsElements.completedAppointments) {
    statsElements.completedAppointments.textContent = data.stats?.completedAppointments || 0;
  }
  
  if (statsElements.totalPayments) {
    statsElements.totalPayments.textContent = Utils.formatCurrency(data.stats?.totalPayments || 0);
  }
  
  if (statsElements.nextAppointment && data.nextAppointment) {
    statsElements.nextAppointment.textContent = `${Utils.formatDate(data.nextAppointment.date)} at ${Utils.formatTime(data.nextAppointment.time)}`;
  }

  // Update appointments table
  updateAppointmentsTable(data.appointments || []);
};

const updateProviderDashboard = (data) => {
  // Update provider stats
  const statsElements = {
    todayAppointments: document.querySelector('.stat-today-appointments .stat-number'),
    totalPatients: document.querySelector('.stat-total-patients .stat-number'),
    activeAdmissions: document.querySelector('.stat-active-admissions .stat-number'),
    monthlyRevenue: document.querySelector('.stat-monthly-revenue .stat-number')
  };

  if (statsElements.todayAppointments) {
    statsElements.todayAppointments.textContent = data.stats?.todayAppointments || 0;
  }
  
  if (statsElements.totalPatients) {
    statsElements.totalPatients.textContent = data.stats?.totalPatients || 0;
  }
  
  if (statsElements.activeAdmissions) {
    statsElements.activeAdmissions.textContent = data.stats?.activeAdmissions || 0;
  }
  
  if (statsElements.monthlyRevenue) {
    statsElements.monthlyRevenue.textContent = Utils.formatCurrency(data.stats?.monthlyRevenue || 0);
  }

  // Update appointments table
  updateAppointmentsTable(data.appointments || []);
};

const updateAdminDashboard = (data) => {
  // Update admin stats
  const statsElements = {
    totalUsers: document.querySelector('.stat-total-users .stat-number'),
    totalAppointments: document.querySelector('.stat-total-appointments .stat-number'),
    totalRevenue: document.querySelector('.stat-total-revenue .stat-number'),
    activeAdmissions: document.querySelector('.stat-active-admissions .stat-number'),
    walkInCases: document.querySelector('.badge.bg-warning') // Walk-in Cases badge
  };

  if (statsElements.totalUsers) {
    statsElements.totalUsers.textContent = data.stats?.totalUsers || 0;
  }
  
  if (statsElements.totalAppointments) {
    statsElements.totalAppointments.textContent = data.stats?.todayAppointments || 0;
  }
  
  if (statsElements.totalRevenue) {
    statsElements.totalRevenue.textContent = Utils.formatCurrency(data.stats?.totalRevenue || 0);
  }
  
  if (statsElements.walkInCases) {
    statsElements.walkInCases.textContent = data.stats?.walkInCases || 0;
  }
  
  // Update tables
  updateAppointmentsTable(data.appointments || []);
  updateUsersTable(data.users || []);
};

// Update appointments table
const updateAppointmentsTable = (appointments) => {
  const tableBody = document.getElementById('appointmentsTableBody');
  
  if (!appointments || appointments.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No appointments found</td></tr>';
    return;
  }
  
  tableBody.innerHTML = appointments.map(appointment => {
    const typeClass = appointment.type === 'Emergency' ? 'bg-danger' : 
                       appointment.type === 'Walk-in' ? 'bg-warning' : 'bg-primary';
    const typeBadge = `<span class="badge ${typeClass}">${appointment.type || 'Regular'}</span>`;
    
    return `
    <tr>
      <td>${appointment.patientId?.firstName || 'N/A'} ${appointment.patientId?.lastName || ''}</td>
      <td>${appointment.providerId?.firstName || 'N/A'} ${appointment.providerId?.lastName || ''}</td>
      <td>${new Date(appointment.date).toLocaleDateString()}</td>
      <td>${appointment.time || 'N/A'}</td>
      <td>${typeBadge}</td>
      <td><span class="badge status-${appointment.status || 'pending'}">${appointment.status || 'Pending'}</span></td>
      <td>
        <span class="badge ${appointment.paymentStatus === 'pending' ? 'bg-warning' : 'bg-success'}">
          ${appointment.paymentStatus || 'Pending'}
        </span>
      </td>
      <td>
        <button class="btn btn-sm btn-outline-primary">View Details</button>
      </td>
    </tr>
    `;
  }).join('');
  `).join('');
};

// Update users table (admin only)
const updateUsersTable = (users) => {
  const tableBody = document.querySelector('.users-table tbody');
  if (!tableBody) return;
  
  if (users.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="5" class="text-center py-4">No users found</td></tr>';
    return;
  }
  
  tableBody.innerHTML = users.map(user => {
    return `
    <tr>
      <td>${user.name || 'N/A'}</td>
      <td>${user.email || 'N/A'}</td>
      <td>${user.role || 'N/A'}</td>
      <td><span class="badge ${user.isActive ? 'bg-success' : 'bg-danger'}">${user.isActive ? 'Active' : 'Inactive'}</span></td>
      <td>
        <button class="btn btn-sm btn-outline-primary">Edit</button>
        <button class="btn btn-sm ${user.isActive ? 'btn-outline-danger' : 'btn-outline-success'}">
          ${user.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </td>
    </tr>
    `;
  }).join('');
};

// Handle appointment actions
window.handleAppointmentAction = async (appointmentId, action) => {
  // Validate appointmentId before making API calls
  if (!appointmentId || appointmentId === 'undefined' || appointmentId === 'null') {
    console.error('Invalid appointment ID:', appointmentId);
    Utils.showToast('Invalid appointment ID', 'error');
    return;
  }
  
  try {
    switch (action) {
      case 'confirm':
        await API.patch(`/appointments/${appointmentId}/confirm`);
        Utils.showToast('Appointment confirmed successfully', 'success');
        break;
      case 'checkin':
        await API.patch(`/appointments/${appointmentId}/checkin`);
        Utils.showToast('Checked in successfully', 'success');
        break;
      case 'cancel':
        const reason = prompt('Please provide a reason for cancellation:');
        if (reason) {
          await API.patch(`/appointments/${appointmentId}/cancel`, { cancellationReason: reason });
          Utils.showToast('Appointment cancelled successfully', 'success');
        }
        break;
    }
    
    // Reload dashboard data
    loadDashboard();
  } catch (error) {
    Utils.showToast(error.message || 'Action failed', 'error');
  }
};

// Handle user actions (admin only)
window.handleUserAction = async (userId, action) => {
  try {
    switch (action) {
      case 'view':
        // Navigate to user details page
        window.location.href = `/pages/user-details.html?id=${userId}`;
        break;
      case 'edit':
        // Navigate to edit user page
        window.location.href = `/pages/edit-user.html?id=${userId}`;
        break;
      case 'activate':
        await API.patch(`/users/${userId}/activate`);
        Utils.showToast('User activated successfully', 'success');
        break;
      case 'deactivate':
        if (confirm('Are you sure you want to deactivate this user?')) {
          await API.patch(`/users/${userId}/deactivate`);
          Utils.showToast('User deactivated successfully', 'success');
        }
        break;
    }
    
    // Reload dashboard data if needed
    if (['activate', 'deactivate'].includes(action)) {
      loadDashboard();
    }
  } catch (error) {
    Utils.showToast(error.message || 'Action failed', 'error');
  }
};

// Load dashboard data
const loadDashboard = async () => {
  try {
    const data = await DashboardService.loadDashboardData();
    DashboardService.updateDashboard(data);
  } catch (error) {
    console.error('Failed to load dashboard:', error);
    Utils.showToast('Failed to load dashboard data', 'error');
  }
};

// Initialize application
const initApp = () => {
  // Update navigation
  Navigation.updateNav();
  Navigation.handleRoleBasedNav();

  // Check if user is logged in and redirect if needed
  const publicPages = ['/login.html', '/register.html', '/index.html', '/'];
  const currentPage = window.location.pathname;
  const isPublicPage = publicPages.some(page => currentPage.includes(page));

  if (!Auth.isLoggedIn() && !isPublicPage) {
    window.location.href = '/pages/login.html';
    return;
  }

  // Load dashboard data if on dashboard page
  if (currentPage.includes('dashboard') || currentPage.includes('patient.html') || 
      currentPage.includes('provider.html') || currentPage.includes('admin.html')) {
    loadDashboard();
  }

  // Setup form handlers
  setupFormHandlers();

  // Setup navigation handlers
  setupNavigationHandlers();

  console.log('MamaCare V2 initialized successfully');
};

// Setup form handlers
const setupFormHandlers = () => {
  // Login form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const submitBtn = loginForm.querySelector('button[type="submit"]');
      Utils.showLoading(submitBtn);
      
      try {
        const formData = new FormData(loginForm);
        const email = formData.get('email');
        const password = formData.get('password');
        
        await Auth.login(email, password);
      } catch (error) {
        Utils.showToast(error.message || 'Login failed', 'error');
      } finally {
        Utils.hideLoading(submitBtn, 'Login');
      }
    });
  }

  // Register form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const submitBtn = registerForm.querySelector('button[type="submit"]');
      Utils.showLoading(submitBtn);
      
      try {
        const formData = new FormData(registerForm);
        const userData = {
          firstName: formData.get('firstName'),
          lastName: formData.get('lastName'),
          email: formData.get('email'),
          phone: formData.get('phone'),
          password: formData.get('password'),
          role: formData.get('role') || 'patient'
        };

        // Add role-specific fields
        if (userData.role === 'patient') {
          userData.dateOfBirth = formData.get('dateOfBirth');
          userData.idNumber = formData.get('idNumber');
          userData.nhifNumber = formData.get('nhifNumber');
        } else if (userData.role === 'provider') {
          userData.specialization = formData.get('specialization');
          userData.licenseNumber = formData.get('licenseNumber');
          userData.department = formData.get('department');
        }
        
        await Auth.register(userData);
      } catch (error) {
        Utils.showToast(error.message || 'Registration failed', 'error');
      } finally {
        Utils.hideLoading(submitBtn, 'Register');
      }
    });
  }
};

// Setup navigation handlers
const setupNavigationHandlers = () => {
  // Logout handler
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      await Auth.logout();
    });
  }

  // Smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });
};

// Update payments table (admin only)
const updatePaymentsTable = (payments) => {
  const tableBody = document.querySelector('.payments-table tbody');
  if (!tableBody) return;
  
  if (payments.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4">No payments found</td></tr>';
    return;
  }
  
  tableBody.innerHTML = payments.map(payment => {
    return `
    <tr>
      <td>${payment.transactionId || 'N/A'}</td>
      <td>${payment.patientId?.phoneNumber || 'N/A'}</td>
      <td>KES ${(payment.amount || 0).toLocaleString()}</td>
      <td>${new Date(payment.date).toLocaleDateString()}</td>
      <td>
        <span class="badge ${payment.status === 'completed' ? 'bg-success' : 'bg-warning'}">
          ${payment.status || 'Pending'}
        </span>
      </td>
      <td>
        <button class="btn btn-sm ${payment.status === 'completed' ? 'btn-outline-secondary' : 'btn-success'}">
          ${payment.status === 'completed' ? 'Receipt' : 'Confirm'}
        </button>
      </td>
    </tr>
    `;
  }).join('');
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Export for use in other scripts
window.MamaCare = {
  Utils,
  API,
  Auth,
  Navigation,
  FormService,
  AppointmentService,
  PaymentService,
  DashboardService,
  CONFIG
};
