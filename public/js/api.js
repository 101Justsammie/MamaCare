// Centralized API Service for MamaCare Frontend
class ApiService {
    constructor() {
        this.baseURL = '';
        this.token = null;
        this.user = null;
    }

    // Initialize with user session
    init() {
        const userSession = localStorage.getItem('mamacare_user') || sessionStorage.getItem('mamacare_user');
        if (userSession) {
            const user = JSON.parse(userSession);
            this.token = user.token;
            this.user = user;
        }
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        // Add authorization header if token exists
        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Authentication methods
    async login(identifier, password) {
        const data = await this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ identifier, password })
        });

        if (data.success) {
            this.token = data.token;
            this.user = data.user;
        }

        return data;
    }

    async register(userData) {
        const data = await this.request('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });

        if (data.success) {
            this.token = data.token;
            this.user = data.user;
        }

        return data;
    }

    // Patient methods (Synchronized with backend/routes/patient.js)
    async getDashboard() {
        return await this.request('/api/patient/dashboard');
    }

    async getAppointments() {
        return await this.request('/api/patient/appointments');
    }

    async getAdmissionStatus() {
        // Patient portal specific endpoint
        return await this.request('/api/patient/admission-status');
    }

    async getDischargeRecords() {
        return await this.request('/api/patient/discharge-records');
    }

    // Appointment methods
    async createAppointment(appointmentData) {
        return await this.request('/api/appointments/create', {
            method: 'POST',
            body: JSON.stringify(appointmentData)
        });
    }

    async getMyAppointments() {
        return await this.request('/api/appointments/my-appointments');
    }

    async getPaymentStatus(appointmentId) {
        return await this.request(`/api/appointments/payment-status/${appointmentId}`);
    }

    // M-Pesa methods
    async initiateStkPush(paymentData) {
        return await this.request('/api/mpesa/stkpush', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
    }

    // Utility methods
    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('mamacare_user');
        sessionStorage.removeItem('mamacare_user');
    }

    isAuthenticated() {
        return !!this.token;
    }

    getUserRole() {
        return this.user?.role;
    }

    getUser() {
        return this.user;
    }

    // Get auth headers for manual fetch calls
    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    // Health check
    async healthCheck() {
        return await this.request('/api/health');
    }
}

// Create global API service instance
const apiService = new ApiService();

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    apiService.init();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ApiService;
} else {
    window.ApiService = ApiService;
    window.api = apiService;
}
