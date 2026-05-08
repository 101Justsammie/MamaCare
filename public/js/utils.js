// MamaCare Hospital Management System - Shared Utilities
// This file contains common utility functions used across multiple pages

// Authentication Check
function checkAuth() {
    const userSession = localStorage.getItem('mamacare_user') || sessionStorage.getItem('mamacare_user');
    if (!userSession) {
        window.location.href = '../../login.html';
        return null;
    }
    return JSON.parse(userSession);
}

// Payment Banner System
function showPaymentBanner(message, type = 'info') {
    // Remove existing banner
    const existingBanner = document.getElementById('paymentBanner');
    if (existingBanner) {
        existingBanner.remove();
    }
    
    // Create banner element
    const banner = document.createElement('div');
    banner.id = 'paymentBanner';
    banner.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 10000;
        padding: 15px;
        text-align: center;
        font-weight: 600;
        font-size: 16px;
        animation: slideDown 0.3s ease-out;
        box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    `;
    
    // Set color based on type
    if (type === 'success') {
        banner.style.background = 'linear-gradient(135deg, #28a745, #20c997)';
        banner.style.color = 'white';
        banner.innerHTML = `<i class="fas fa-check-circle me-2"></i>${message}`;
    } else if (type === 'error') {
        banner.style.background = 'linear-gradient(135deg, #dc3545, #c82333)';
        banner.style.color = 'white';
        banner.innerHTML = `<i class="fas fa-times-circle me-2"></i>${message}`;
    } else if (type === 'warning') {
        banner.style.background = 'linear-gradient(135deg, #ffc107, #e0a800)';
        banner.style.color = '#212529';
        banner.innerHTML = `<i class="fas fa-exclamation-triangle me-2"></i>${message}`;
    } else {
        banner.style.background = 'linear-gradient(135deg, #17a2b8, #138496)';
        banner.style.color = 'white';
        banner.innerHTML = `<i class="fas fa-info-circle me-2"></i>${message}`;
    }
    
    document.body.appendChild(banner);
    
    // Auto-remove after 8 seconds for info/warning, 5 seconds for success/error
    const timeout = type === 'success' || type === 'error' ? 5000 : 8000;
    setTimeout(() => {
        if (banner.parentNode) {
            banner.style.animation = 'slideUp 0.3s ease-out';
            setTimeout(() => {
                if (banner.parentNode) {
                    banner.parentNode.removeChild(banner);
                }
            }, 300);
        }
    }, timeout);
}

// Progress Banner System (for enhanced payment feedback)
function showProgressBanner(message) {
    // Remove existing banner
    const existingBanner = document.getElementById('progressBanner');
    if (existingBanner) {
        existingBanner.remove();
    }
    
    // Create banner element
    const banner = document.createElement('div');
    banner.id = 'progressBanner';
    banner.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: linear-gradient(90deg, #17a2b8, #138496);
        color: white;
        padding: 15px;
        text-align: center;
        font-weight: 600;
        font-size: 16px;
        z-index: 10000;
        animation: progressPulse 2s infinite;
        box-shadow: 0 4px 20px rgba(0,0,0,0.2);
    `;
    banner.innerHTML = `
        <i class="fas fa-spinner fa-spin me-2"></i>
        ${message}
    `;
    document.body.appendChild(banner);
    
    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes progressPulse {
            0% { opacity: 0.8; }
            50% { opacity: 1; }
            100% { opacity: 0.8; }
        }
        @keyframes slideDown {
            from { transform: translateY(-100%); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        @keyframes slideUp {
            from { transform: translateY(0); opacity: 1; }
            to { transform: translateY(-100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (banner.parentNode) {
            banner.parentNode.removeChild(banner);
        }
        if (style.parentNode) {
            style.parentNode.removeChild(style);
        }
    }, 10000);
}

// User Message System
function showUserMessage(message, type = 'info') {
    const messageContainer = document.getElementById('messageContainer');
    if (!messageContainer) return;
    
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.style.cssText = `
        padding: 1rem;
        margin-bottom: 1rem;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 8px;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    // Add icon based on type
    const icon = type === 'error' ? 'fa-exclamation-triangle' : 
                type === 'success' ? 'fa-check-circle' : 
                'fa-info-circle';
    
    messageEl.innerHTML = `
        <i class="fas ${icon}"></i>
        <span>${message}</span>
    `;
    
    messageContainer.appendChild(messageEl);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        messageEl.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.parentNode.removeChild(messageEl);
            }
        }, 300);
    }, 5000);
}

// Logout Function
function logout() {
    localStorage.removeItem('mamacare_user');
    sessionStorage.removeItem('mamacare_user');
    window.location.href = '../../home.html';
}

// Format Date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Format Date Time
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Calculate Duration
function calculateDuration(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate || new Date());
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
}

// Export functions for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        checkAuth,
        showPaymentBanner,
        showProgressBanner,
        showUserMessage,
        logout,
        formatDate,
        formatDateTime,
        calculateDuration
    };
}
