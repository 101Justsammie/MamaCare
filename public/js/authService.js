// Authentication Service for MamaCare Frontend
class AuthService {
    constructor() {
        this.api = window.api || null;

        if (!this.api) {
            console.error("API service not loaded before authService.js");
        }
    }

    // Login method
    async login(identifier, password, rememberMe = false) {
        try {
            const response = await this.api.login(identifier, password);
            
            if (response.success) {
                // Store user session
                const userData = {
                    token: response.token,
                    user_id: response.user.user_id,
                    full_name: response.user.full_name,
                    id_number: response.user.id_number,
                    phone_number: response.user.phone_number,
                    email: response.user.email,
                    role: response.user.role,
                    timestamp: Date.now()
                };
                
                if (rememberMe) {
                    localStorage.setItem('mamacare_user', JSON.stringify(userData));
                } else {
                    sessionStorage.setItem('mamacare_user', JSON.stringify(userData));
                }
                
                return { success: true, user: response.user };
            } else {
                return { success: false, message: response.message };
            }
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    // Register method
    async register(userData, rememberMe = false) {
        try {
            const response = await this.api.register(userData);
            
            if (response.success) {
                // Store user session
                const sessionData = {
                    token: response.token,
                    user_id: response.user.user_id,
                    full_name: response.user.full_name,
                    id_number: response.user.id_number,
                    phone_number: response.user.phone_number,
                    email: response.user.email,
                    role: response.user.role,
                    timestamp: Date.now()
                };
                
                if (rememberMe) {
                    localStorage.setItem('mamacare_user', JSON.stringify(sessionData));
                } else {
                    sessionStorage.setItem('mamacare_user', JSON.stringify(sessionData));
                }
                
                return { success: true, user: response.user };
            } else {
                return { success: false, message: response.message };
            }
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    // Logout method
    logout() {
        this.api.logout();
        window.location.href = '/home.html';
    }

    // Check if user is authenticated
    isAuthenticated() {
        if (!this.api) return false;
        return this.api.isAuthenticated();
    }

    // Get auth headers for API calls
    getAuthHeaders() {
        if (!this.api) return {};
        return this.api.getAuthHeaders();
    }

    // Get current user
    getCurrentUser() {
        return this.api.getUser();
    }

    // Get user role
    getUserRole() {
        return this.api.getUserRole();
    }

    // Check session validity
    isSessionValid() {
        const userSession = localStorage.getItem('mamacare_user') || sessionStorage.getItem('mamacare_user');
        
        if (userSession) {
            const user = JSON.parse(userSession);
            const sessionAge = Date.now() - user.timestamp;
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours
            
            return sessionAge < maxAge;
        }
        
        return false;
    }

    // Redirect based on user role
    redirectByRole(role) {
        switch(role) {
            case 'patient':
                window.location.href = '/pages/patient/my-appointments.html';
                break;
            case 'doctor':
                window.location.href = '/pages/doctor/appointments.html';
                break;
            case 'admin':
                window.location.href = '/pages/admin/dashboard.html';
                break;
            default:
                window.location.href = '/home.html';
        }
    }

    // Auto-redirect if session exists
    autoRedirect() {
        if (this.isAuthenticated() && this.isSessionValid()) {
            const user = this.getCurrentUser();
            this.redirectByRole(user.role);
            return true;
        }
        
        // Clear expired session
        const userSession = localStorage.getItem('mamacare_user') || sessionStorage.getItem('mamacare_user');
        if (userSession) {
            const user = JSON.parse(userSession);
            const sessionAge = Date.now() - user.timestamp;
            const maxAge = 24 * 60 * 60 * 1000; // 24 hours
            
            if (sessionAge >= maxAge) {
                localStorage.removeItem('mamacare_user');
                sessionStorage.removeItem('mamacare_user');
            }
        }
        
        return false;
    }

    // Show status message
    showMessage(message, type = 'info') {
        const statusDiv = document.getElementById('statusMessage');
        if (statusDiv) {
            statusDiv.innerHTML = `
                <div class="alert alert-${type} alert-dismissible fade show" role="alert">
                    ${message}
                    <button type="button" class="btn-close" onclick="this.parentElement.remove()"></button>
                </div>
            `;
            
            // Auto dismiss after 5 seconds
            setTimeout(() => {
                const alert = statusDiv.querySelector('.alert');
                if (alert) {
                    alert.classList.remove('show');
                    setTimeout(() => alert.remove(), 150);
                }
            }, 5000);
        }
    }
}

// Create global auth service instance
const authService = new AuthService();

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthService;
} else {
    window.AuthService = AuthService;
    window.auth = authService;
}
