// MamaCare V2 - Authentication Utilities

/**
 * Check if user is authenticated
 * @returns {string|null} Token if authenticated, null otherwise
 */
function checkAuth() {
    const token = localStorage.getItem('mamacare_token') || 
                  sessionStorage.getItem('mamacare_token') ||
                  localStorage.getItem('token') || 
                  sessionStorage.getItem('token');
    
    const currentPath = window.location.pathname;
    
    // Prevent redirect loop - don't redirect if already on index.html
    if (!token && !currentPath.includes('index.html')) {
        window.location.href = 'index.html';
        return null;
    }
    
    // Don't redirect authenticated users from index.html
    if (token && currentPath.includes('index.html')) {
        window.location.href = 'home.html';
        return null;
    }
    
    if (!token) {
        return null;
    }
    
    // Check if token is expired (simple check)
    try {
        // Handle mock tokens (base64 encoded without dots)
        if (!token.includes('.')) {
            // This is a mock token, just return it
            return token;
        }
        
        const payload = JSON.parse(atob(token.split('.')[1]));
        const now = Date.now() / 1000;
        
        if (payload.exp && payload.exp < now) {
            // Token expired
            logout();
            return null;
        }
    } catch (e) {
        // Invalid token format - handle mock tokens
        if (token.length > 10) {
            return token;
        }
        logout();
        return null;
    }
    
    return token;
}

/**
 * Get current user from storage
 * @returns {Object|null} User object or null
 */
function getCurrentUser() {
    const user = localStorage.getItem('mamacare_user') || 
                 sessionStorage.getItem('mamacare_user') ||
                 localStorage.getItem('user') || 
                 sessionStorage.getItem('user');
    
    if (user) {
        try {
            return JSON.parse(user);
        } catch (e) {
            console.error('Error parsing user data:', e);
            return null;
        }
    }
    
    return null;
}

/**
 * Get authentication headers for API requests
 * @returns {Object} Headers object with Authorization
 */
function getAuthHeaders() {
    const token = checkAuth();
    if (!token) return {};
    
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

/**
 * Store authentication data
 * @param {string} token - JWT token
 * @param {Object} user - User object
 * @param {boolean} remember - Whether to remember login
 */
function storeAuthData(token, user, remember = false) {
    if (remember) {
        localStorage.setItem('mamacare_token', token);
        localStorage.setItem('mamacare_user', JSON.stringify(user));
    } else {
        sessionStorage.setItem('mamacare_token', token);
        sessionStorage.setItem('mamacare_user', JSON.stringify(user));
    }
}

/**
 * Clear authentication data and logout
 */
function logout() {
    // Clear all auth-related storage
    localStorage.removeItem('mamacare_token');
    localStorage.removeItem('mamacare_user');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    sessionStorage.removeItem('mamacare_token');
    sessionStorage.removeItem('mamacare_user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    
    // Redirect to login only if not already on index.html
    const currentPath = window.location.pathname;
    if (!currentPath.includes('index.html')) {
        window.location.href = 'index.html';
    }
}

/**
 * Update user storage with new data
 * @param {Object} user - Updated user object
 */
function updateUserStorage(user) {
    const localStorageUser = localStorage.getItem('mamacare_user') || localStorage.getItem('user');
    const sessionStorageUser = sessionStorage.getItem('mamacare_user') || sessionStorage.getItem('user');
    
    if (localStorageUser) {
        localStorage.setItem('mamacare_user', JSON.stringify(user));
        localStorage.setItem('user', JSON.stringify(user));
    }
    
    if (sessionStorageUser) {
        sessionStorage.setItem('mamacare_user', JSON.stringify(user));
        sessionStorage.setItem('user', JSON.stringify(user));
    }
}

/**
 * Refresh authentication token
 * @returns {Promise<string|null>} New token or null
 */
async function refreshToken() {
    try {
        const response = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: checkAuth()
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            const user = getCurrentUser();
            storeAuthData(data.token, user, localStorage.getItem('mamacare_token') !== null);
            return data.token;
        }
        
        return null;
    } catch (error) {
        console.error('Error refreshing token:', error);
        return null;
    }
}

/**
 * Verify token validity
 * @returns {Promise<boolean>} True if token is valid
 */
async function verifyToken() {
    try {
        const response = await fetch('/api/auth/verify', {
            method: 'POST',
            headers: getAuthHeaders()
        });
        
        const data = await response.json();
        return data.success;
    } catch (error) {
        console.error('Error verifying token:', error);
        return false;
    }
}

/**
 * Get user permissions based on role
 * @param {string} role - User role
 * @returns {Array} Array of permissions
 */
function getUserPermissions(role) {
    const permissions = {
        patient: [
            'view_own_profile',
            'view_own_appointments',
            'book_appointments',
            'make_payments',
            'view_own_medical_records'
        ],
        provider: [
            'view_patient_list',
            'manage_appointments',
            'view_medical_records',
            'prescribe_medications',
            'admit_patients',
            'view_dashboard'
        ],
        admin: [
            'manage_users',
            'view_all_records',
            'manage_system',
            'generate_reports',
            'view_all_appointments',
            'manage_admissions',
            'view_dashboard'
        ]
    };
    
    return permissions[role] || [];
}

/**
 * Check if user has specific permission
 * @param {string} permission - Permission to check
 * @returns {boolean} True if user has permission
 */
function hasPermission(permission) {
    const user = getCurrentUser();
    if (!user) return false;
    
    const userPermissions = getUserPermissions(user.role);
    return userPermissions.includes(permission);
}

/**
 * Require authentication before accessing a page
 * @param {Function} callback - Function to execute if authenticated
 */
function requireAuth(callback) {
    const token = checkAuth();
    if (token && callback) {
        callback();
    }
}

/**
 * Handle API response with authentication check
 * @param {Response} response - Fetch response
 * @returns {Promise<Object>} Response data
 */
async function handleAuthResponse(response) {
    if (response.status === 401) {
        // Token expired or invalid
        const refreshed = await refreshToken();
        if (refreshed) {
            // Retry the original request with new token
            // This would need to be implemented per request
            showStatus('Session refreshed. Please try again.', 'info');
        } else {
            logout();
        }
        return null;
    }
    
    return response.json();
}

/**
 * Initialize authentication on page load
 */
function initializeAuth() {
    // Check authentication status
    const token = checkAuth();
    if (!token) return;
    
    // Verify token is still valid
    verifyToken().then(isValid => {
        if (!isValid) {
            logout();
        }
    });
    
    // Set up auto-logout timer (optional)
    const user = getCurrentUser();
    if (user && user.sessionTimeout) {
        setTimeout(() => {
            showStatus('Session expired due to inactivity', 'warning');
            logout();
        }, user.sessionTimeout * 1000); // Convert to milliseconds
    }
}

/**
 * Setup activity monitoring for auto-logout
 */
function setupActivityMonitoring() {
    let activityTimer;
    const inactivityTimeout = 30 * 60 * 1000; // 30 minutes
    
    function resetTimer() {
        clearTimeout(activityTimer);
        activityTimer = setTimeout(() => {
            showStatus('Session expired due to inactivity', 'warning');
            logout();
        }, inactivityTimeout);
    }
    
    // Monitor user activity
    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(event => {
        document.addEventListener(event, resetTimer, true);
    });
    
    // Start timer
    resetTimer();
}

/**
 * Get role-based redirect URL
 * @param {string} role - User role
 * @returns {string} Redirect URL
 */
function getRoleRedirect(role) {
    switch(role) {
        case 'admin':
            return 'pages/admin.html';
        case 'provider':
            return 'pages/provider.html';
        case 'patient':
        default:
            return 'pages/dashboard.html';
    }
}

/**
 * Check if user can access specific page
 * @param {string} page - Page name
 * @returns {boolean} True if user can access
 */
function canAccessPage(page) {
    const user = getCurrentUser();
    if (!user) return false;
    
    const pagePermissions = {
        'dashboard': ['patient', 'provider', 'admin'],
        'appointments': ['patient', 'provider', 'admin'],
        'payments': ['patient', 'provider', 'admin'],
        'admissions': ['provider', 'admin'],
        'medical-records': ['patient', 'provider', 'admin'],
        'profile': ['patient', 'provider', 'admin'],
        'provider': ['provider', 'admin'],
        'admin': ['admin']
    };
    
    const allowedRoles = pagePermissions[page] || [];
    return allowedRoles.includes(user.role);
}

/**
 * Initialize page access control
 */
function initializePageAccess() {
    const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
    
    if (!canAccessPage(currentPage)) {
        showStatus('You do not have permission to access this page', 'error');
        const user = getCurrentUser();
        if (user) {
            window.location.href = getRoleRedirect(user.role);
        } else {
            window.location.href = '../index.html';
        }
    }
}

/**
 * Export authentication utilities
 */
window.AuthUtils = {
    checkAuth,
    getCurrentUser,
    getAuthHeaders,
    storeAuthData,
    logout,
    updateUserStorage,
    refreshToken,
    verifyToken,
    getUserPermissions,
    hasPermission,
    requireAuth,
    handleAuthResponse,
    initializeAuth,
    setupActivityMonitoring,
    getRoleRedirect,
    canAccessPage,
    initializePageAccess
};

// Make functions globally available
window.checkAuth = checkAuth;
window.getCurrentUser = getCurrentUser;
window.getAuthHeaders = getAuthHeaders;
window.storeAuthData = storeAuthData;
window.logout = logout;
window.updateUserStorage = updateUserStorage;
window.refreshToken = refreshToken;
window.verifyToken = verifyToken;
window.getUserPermissions = getUserPermissions;
window.hasPermission = hasPermission;
window.requireAuth = requireAuth;
window.handleAuthResponse = handleAuthResponse;
window.initializeAuth = initializeAuth;
window.setupActivityMonitoring = setupActivityMonitoring;
window.getRoleRedirect = getRoleRedirect;
window.canAccessPage = canAccessPage;
window.initializePageAccess = initializePageAccess;

// Initialize authentication on DOM ready (optional - call manually if needed)
// document.addEventListener('DOMContentLoaded', function() {
//     initializeAuth();
//     initializePageAccess();
//     setupActivityMonitoring();
// });
