// Expose ModernSidebar globally immediately to prevent errors during component load
window.ModernSidebar = {
    toggle: function() {
        if (window.innerWidth > 1024) return;
        
        const sidebar = document.querySelector('.modern-sidebar');
        const overlay = document.querySelector('.mobile-overlay');
        if (sidebar) {
            const isOpen = sidebar.classList.toggle('open');
            if (overlay) {
                if (isOpen) {
                    overlay.classList.add('show');
                    document.body.style.overflow = 'hidden';
                } else {
                    overlay.classList.remove('show');
                    document.body.style.overflow = '';
                }
            }
        }
    },
    close: function() {
        const sidebar = document.querySelector('.modern-sidebar');
        const overlay = document.querySelector('.mobile-overlay');
        if (sidebar) sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('show');
        document.body.style.overflow = '';
    }
};

// Initialize sidebar functionality
document.addEventListener('DOMContentLoaded', async function () {
    // Check if there is a sidebar container to load into
    const sidebarContainer = document.getElementById('sidebarContainer');
    if (sidebarContainer) {
        const type = sidebarContainer.getAttribute('data-sidebar-type') || 'admin';
        await loadSidebarComponent(type);
    } else {
        // If sidebar is already in DOM, just initialize
        initializeSidebar();
        setActiveNavigation();
        setupMobileToggle();
        setupKeyboardShortcuts();
        setupLogoutButton();
    }
});

// Load sidebar component HTML
async function loadSidebarComponent(type) {
    try {
        const sidebarContainer = document.getElementById('sidebarContainer');
        if (!sidebarContainer) return;

        // Path is relative to the page location (usually in /pages/admin, /pages/doctor, etc.)
        // So ../assets/components/ is the correct path
        const response = await fetch(`../assets/components/${type}-sidebar-modern.html`);
        if (!response.ok) throw new Error(`Failed to load ${type} sidebar`);

        const html = await response.text();
        sidebarContainer.innerHTML = html;
        console.log(`[Sidebar] Component ${type} loaded successfully`);

        // After loading, re-initialize sidebar behavior to bind events
        initializeSidebar();
        setActiveNavigation();
        setupMobileToggle();
        setupKeyboardShortcuts();
        setupLogoutButton();

        // Dispatch event that sidebar is loaded
        document.dispatchEvent(new CustomEvent('sidebarLoaded', { detail: { type } }));
    } catch (error) {
        console.error('[Sidebar] Loading error:', error);
    }
}

// Initialize sidebar behavior
function initializeSidebar() {
    const sidebar = document.querySelector('.modern-sidebar');
    const overlay = document.querySelector('.mobile-overlay');

    if (!sidebar) return;

    // Set initial state based on viewport
    if (window.innerWidth <= 1024) {
        sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('show');
    } else {
        // Force closed on desktop to prevent any persistent mobile states
        sidebar.classList.remove('open');
        if (overlay) overlay.classList.remove('show');
        document.body.style.overflow = '';
    }

    // Handle window resize
    window.addEventListener('resize', function () {
        if (window.innerWidth > 1024) {
            sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('show');
            document.body.style.overflow = '';
        }
    });
}

// Set active navigation item based on current page
function setActiveNavigation() {
    const currentPath = window.location.pathname;
    const currentPage = currentPath.split('/').pop() || 'dashboard.html';

    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        // Handle both simple filename and full path matches
        if (href === currentPage ||
            (currentPage === '' && href === 'dashboard.html') ||
            currentPath.endsWith(href)) {
            link.classList.add('active');
        }
    });
}

// Setup mobile toggle functionality
function setupMobileToggle() {
    const toggleBtn = document.querySelector('.mobile-menu-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            ModernSidebar.toggle();
        });
    }

    const overlay = document.querySelector('.mobile-overlay');
    if (overlay) {
        overlay.addEventListener('click', function () {
            ModernSidebar.close();
        });
    }
}

// Toggle sidebar open/close (deprecated - use ModernSidebar.toggle)
function toggleSidebar() {
    ModernSidebar.toggle();
}

// Close sidebar (deprecated - use ModernSidebar.close)
function closeSidebar() {
    ModernSidebar.close();
}

// Setup keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
        // ESC key closes sidebar
        if (e.key === 'Escape') {
            const sidebar = document.querySelector('.modern-sidebar');
            if (sidebar && sidebar.classList.contains('open')) {
                closeSidebar();
            }
        }

        // Ctrl/Cmd + K toggles sidebar
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            toggleSidebar();
        }
    });
}

// Smooth scroll for navigation links
document.addEventListener('click', function (e) {
    const link = e.target.closest('.nav-link');
    if (link && link.getAttribute('href') && link.getAttribute('href').startsWith('#')) {
        e.preventDefault();
        const targetId = link.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
            targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });

            // Close mobile sidebar after navigation
            if (window.innerWidth <= 1024) {
                closeSidebar();
            }
        }
    }
});

// Add animation classes to elements when they come into view
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);

    // Observe dashboard cards and other elements
    const animateElements = document.querySelectorAll('.dashboard-card, .stat-card, .action-card');
    animateElements.forEach(el => observer.observe(el));
}

// Initialize scroll animations
setTimeout(setupScrollAnimations, 100);

// Setup logout button functionality
function setupLogoutButton() {
    const logoutBtn = document.querySelector('.logout-button');
    if (!logoutBtn) return;

    // Remove inline onclick and add event listener
    logoutBtn.removeAttribute('onclick');
    logoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        handleLogout();
    });
}

// Global logout handler
function handleLogout() {
    console.log('[Sidebar] Logout initiated');
    if (confirm('Are you sure you want to logout?')) {
        if (window.auth && typeof window.auth.logout === 'function') {
            window.auth.logout();
        } else {
            localStorage.removeItem('mamacare_user');
            sessionStorage.removeItem('mamacare_user');
            window.location.href = '/home.html';
        }
    }
}


// Export functions for global access
window.ModernSidebar = {
    toggle: toggleSidebar,
    close: closeSidebar,
    logout: handleLogout,
    open: function () {
        const sidebar = document.querySelector('.modern-sidebar');
        if (sidebar && !sidebar.classList.contains('open')) {
            toggleSidebar();
        }
    }
};

// Make logout available globally for any legacy inline onclicks
window.logout = handleLogout;
