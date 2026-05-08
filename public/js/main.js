// MamaCare V2 - Main JavaScript Utilities

// Global functions for status messages and common utilities

/**
 * Display status message to the user
 * @param {string} message - The message to display
 * @param {string} type - Type of message: 'success', 'error', 'warning', 'info'
 */
function showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('statusMessage');
    if (!statusDiv) return;
    
    const statusClass = type === 'success' ? 'status-success' : 
                        type === 'error' ? 'status-error' : 
                        type === 'warning' ? 'status-warning' : 'status-info';
    
    statusDiv.innerHTML = `<div class="${statusClass}">${message}</div>`;
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        statusDiv.innerHTML = '';
    }, 5000);
}

/**
 * Format date to readable format
 * @param {string|Date} date - Date to format
 * @param {string} format - Format type: 'short', 'long', 'time'
 * @returns {string} Formatted date
 */
function formatDate(date, format = 'short') {
    if (!date) return 'N/A';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return 'Invalid Date';
    
    switch(format) {
        case 'short':
            return dateObj.toLocaleDateString('en-KE');
        case 'long':
            return dateObj.toLocaleDateString('en-KE', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
        case 'time':
            return dateObj.toLocaleString('en-KE', { 
                weekday: 'short', 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        default:
            return dateObj.toLocaleDateString('en-KE');
    }
}

/**
 * Format currency to Kenyan Shillings
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency
 */
function formatCurrency(amount) {
    if (isNaN(amount)) return 'KES 0';
    return new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 0
    }).format(amount);
}

/**
 * Validate Kenyan phone number
 * @param {string} phone - Phone number to validate
 * @returns {boolean} True if valid
 */
function validateKenyanPhone(phone) {
    if (!phone) return false;
    
    // Remove spaces and special characters
    const cleanPhone = phone.replace(/\s/g, '');
    
    // Kenyan phone number patterns
    const patterns = [
        /^07[0-9]{8}$/,           // 07xxxxxxxx
        /^01[0-9]{8}$/,           // 01xxxxxxxx
        /^\+2547[0-9]{8}$/,       // +2547xxxxxxxx
        /^2547[0-9]{8}$/          // 2547xxxxxxxx
    ];
    
    return patterns.some(pattern => pattern.test(cleanPhone));
}

/**
 * Format phone number to standard format
 * @param {string} phone - Phone number to format
 * @returns {string} Formatted phone number
 */
function formatPhoneNumber(phone) {
    if (!phone) return '';
    
    const cleanPhone = phone.replace(/\s/g, '');
    
    if (cleanPhone.startsWith('+254')) {
        return cleanPhone;
    } else if (cleanPhone.startsWith('254')) {
        return '+' + cleanPhone;
    } else if (cleanPhone.startsWith('07') || cleanPhone.startsWith('01')) {
        return '+254' + cleanPhone.substring(1);
    }
    
    return cleanPhone;
}

/**
 * Calculate age from date of birth
 * @param {string|Date} dob - Date of birth
 * @returns {number} Age in years
 */
function calculateAge(dob) {
    if (!dob) return 0;
    
    const birthDate = new Date(dob);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    
    return age;
}

/**
 * Generate random ID
 * @param {number} length - Length of ID
 * @returns {string} Random ID
 */
function generateId(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * Debounce function to limit API calls
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, delay) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} True if successful
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showStatus('Copied to clipboard', 'success');
        return true;
    } catch (err) {
        console.error('Failed to copy text: ', err);
        showStatus('Failed to copy to clipboard', 'error');
        return false;
    }
}

/**
 * Download data as JSON file
 * @param {Object} data - Data to download
 * @param {string} filename - Filename
 */
function downloadJSON(data, filename) {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Print content
 * @param {string} elementId - Element ID to print
 */
function printContent(elementId) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Print</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                @media print { body { margin: 0; } }
            </style>
        </head>
        <body>
            ${element.innerHTML}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
    printWindow.close();
}

/**
 * Show loading state on button
 * @param {HTMLElement} button - Button element
 * @param {string} loadingText - Loading text
 * @returns {Function} Function to restore button
 */
function showButtonLoading(button, loadingText = 'Loading...') {
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span> ${loadingText}`;
    
    return function() {
        button.disabled = false;
        button.innerHTML = originalText;
    };
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Get query parameter from URL
 * @param {string} name - Parameter name
 * @returns {string|null} Parameter value
 */
function getQueryParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

/**
 * Set query parameter in URL
 * @param {string} name - Parameter name
 * @param {string} value - Parameter value
 */
function setQueryParam(name, value) {
    const url = new URL(window.location);
    url.searchParams.set(name, value);
    window.history.replaceState({}, '', url);
}

/**
 * Remove query parameter from URL
 * @param {string} name - Parameter name
 */
function removeQueryParam(name) {
    const url = new URL(window.location);
    url.searchParams.delete(name);
    window.history.replaceState({}, '', url);
}

/**
 * Show confirmation dialog
 * @param {string} message - Confirmation message
 * @param {Function} onConfirm - Callback on confirm
 * @param {Function} onCancel - Callback on cancel
 */
function showConfirmation(message, onConfirm, onCancel) {
    if (confirm(message)) {
        if (onConfirm) onConfirm();
    } else {
        if (onCancel) onCancel();
    }
}

/**
 * Initialize tooltips and popovers
 */
function initializeTooltips() {
    // Initialize Bootstrap tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Initialize Bootstrap popovers
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
}

/**
 * Handle keyboard shortcuts
 */
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + S for save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            const saveButton = document.querySelector('[onclick*="save"], [onclick*="submit"]');
            if (saveButton) {
                saveButton.click();
            }
        }
        
        // Escape to close modals
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal.show');
            if (openModal) {
                const modal = bootstrap.Modal.getInstance(openModal);
                if (modal) {
                    modal.hide();
                }
            }
        }
    });
}

/**
 * Initialize application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeTooltips();
    initializeKeyboardShortcuts();
    
    // Add smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });
});

/**
 * Handle network errors gracefully
 * @param {Error} error - Error object
 * @param {string} context - Context where error occurred
 */
function handleNetworkError(error, context = 'operation') {
    console.error(`Network error during ${context}:`, error);
    
    if (error.message === 'Failed to fetch') {
        showStatus('Network connection lost. Please check your internet connection.', 'error');
    } else if (error.status === 401) {
        showStatus('Session expired. Please login again.', 'error');
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 2000);
    } else if (error.status === 403) {
        showStatus('You do not have permission to perform this action.', 'error');
    } else if (error.status === 404) {
        showStatus('The requested resource was not found.', 'error');
    } else if (error.status >= 500) {
        showStatus('Server error. Please try again later.', 'error');
    } else {
        showStatus('An unexpected error occurred. Please try again.', 'error');
    }
}

/**
 * Export utilities for use in other files
 */
window.MamaCareUtils = {
    showStatus,
    formatDate,
    formatCurrency,
    validateKenyanPhone,
    formatPhoneNumber,
    calculateAge,
    generateId,
    debounce,
    copyToClipboard,
    downloadJSON,
    printContent,
    showButtonLoading,
    validateEmail,
    getQueryParam,
    setQueryParam,
    removeQueryParam,
    showConfirmation,
    handleNetworkError
};

// Make functions globally available
window.showStatus = showStatus;
window.formatDate = formatDate;
window.formatCurrency = formatCurrency;
window.validateKenyanPhone = validateKenyanPhone;
window.formatPhoneNumber = formatPhoneNumber;
window.calculateAge = calculateAge;
window.generateId = generateId;
window.debounce = debounce;
window.copyToClipboard = copyToClipboard;
window.downloadJSON = downloadJSON;
window.printContent = printContent;
window.showButtonLoading = showButtonLoading;
window.validateEmail = validateEmail;
window.getQueryParam = getQueryParam;
window.setQueryParam = setQueryParam;
window.removeQueryParam = removeQueryParam;
window.showConfirmation = showConfirmation;
window.handleNetworkError = handleNetworkError;
