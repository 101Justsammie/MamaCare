# MamaCare UI Style Mapping & Design Control Documentation

This document serves as the master map for the MamaCare Hospital Management System's frontend architecture. It identifies where every visual element is controlled, which files manage them, and how to safely customize the design without breaking the application logic.

---

## 1. Global Style Controller
**Primary File:** [`public/css/main-consolidated.css`](file:///c:/Users/sam/Desktop/versions/version%208/public/css/main-consolidated.css)
This is the "Single Source of Truth" for the entire system (Patient, Doctor, and Admin portals).

### A. Core Design Tokens (Variables)
| Element Type | Control Lines | Variable Name | How to Change |
| :--- | :--- | :--- | :--- |
| **Primary Brand Color** | 13 | `--teal-brand` | Change hex code (e.g., `#0d7a63` -> `#2a9d8f`) |
| **Brand Glow (Teal)** | 16 | `--teal-glow` | Adjust for highlight effects |
| **Background Color** | 34 | `--bg-primary` | Main page background |
| **Sidebar Width** | 55 | `--sidebar-width` | Adjust to widen/shrink sidebars |
| **Border Radius** | 49-52 | `--radius-*` | Change rounding of cards and buttons |

### B. Typography
**Location:** Lines 185-200
*   **Font Family:** Controlled on line 189. Currently using `'Inter'`.
*   **Headers:** Line 193 controls `h1` through `h6` weights and letter spacing.

### C. Layout Components
| Component | Control Lines | Description |
| :--- | :--- | :--- |
| **Sidebar Container** | 1101-1113 | `.modern-sidebar` - Fixed positioning and shadows. |
| **Main Content Area** | 1028-1037 | `.main-content` - Controls the white space around the portal content. |
| **Content Header** | 1057-1061 | `.content-header` - Title section at the top of every page. |

### D. UI Element Mapping
| Element | Control Lines | Class Name | Related Files |
| :--- | :--- | :--- | :--- |
| **Global Buttons** | 1387-1402 | `.btn` | All portal pages |
| **Primary Button** | 1437-1448 | `.btn-primary` | Used for "Book", "Register", "Submit" |
| **Data Tables** | 1607-1616 | `.mamacare-table` | Admission lists, Patient lists |
| **Status Badges** | 1657-1669 | `.status-badge` | Paid/Pending, Admitted/Discharged |
| **Stat Cards** | 1775-1783 | `.stat-card` | Admin/Doctor Dashboard metrics |
| **Alert Banners** | 1844-1853 | `.alert` | Success/Error messages |

---

## 2. Portal-Specific Overrides
While `main-consolidated.css` handles 90% of the styling, each portal has specific overrides within its own files.

### A. Patient Portal
*   **Key File:** [`public/pages/patient/book-appointment.html`](file:///c:/Users/sam/Desktop/versions/version%208/public/pages/patient/book-appointment.html)
*   **Design Control Block:** Lines 31-728
*   **Unique Elements:** 
    *   **Banner Animations:** Controlled via `@keyframes` (Line 32).
    *   **Form Cards:** Specific layout for the booking flow (Line 442).

### B. Doctor Portal
*   **Key File:** [`public/pages/doctor/patients.html`](file:///c:/Users/sam/Desktop/versions/version%208/public/pages/doctor/patients.html)
*   **Design Control Block:** Lines 27-250
*   **Unique Elements:**
    *   **Search/Filter Grid:** Line 93 controls the multi-column layout for patient lookup.
    *   **Modal Interactivity:** Handled by `modern-sidebar.js` but styled in `main-consolidated.css`.

### C. Admin Portal
*   **Key File:** [`public/pages/admin/dashboard.html`](file:///c:/Users/sam/Desktop/versions/version%208/public/pages/admin/dashboard.html)
*   **Design Control Block:** Lines 23-146
*   **Unique Elements:**
    *   **Dashboard Layout:** Line 27 controls the 2-column grid.
    *   **Stats Table:** Line 44 controls the high-density administrative data table.

---

## 3. Component Architecture
The system uses a **Component-Based Sidebar** that is shared across all portals but styled centrally.

*   **Logic File:** [`public/pages/assets/modern-sidebar.js`](file:///c:/Users/sam/Desktop/versions/version%208/public/pages/assets/modern-sidebar.js)
*   **HTML Template:** [`public/pages/assets/components/doctor-sidebar-modern.html`](file:///c:/Users/sam/Desktop/versions/version%208/public/pages/assets/components/doctor-sidebar-modern.html)
*   **Styling:** Managed in `main-consolidated.css` under Section 7 (Line 1098).

---

## 4. How to Customize - Quick Guide

### To Change the System Theme:
1.  Open `public/css/main-consolidated.css`.
2.  Go to Line 11 (`:root`).
3.  Update `--teal-brand` to your new primary color.
4.  Update `--bg-primary` for the background.

### To Adjust Button Rounding:
1.  Open `public/css/main-consolidated.css`.
2.  Go to Line 50 (`--radius-md`).
3.  Change `8px` to `0px` (square) or `20px` (pill-shaped).

### To Modify the Sidebar:
1.  **Width:** Change `--sidebar-width` on Line 55.
2.  **Colors:** Look for `.modern-sidebar` on Line 1101.
3.  **Links:** Look for `.nav-link` on Line 1176.

---

## 5. Critical Maintenance Note
> [!WARNING]
> When updating `main-consolidated.css`, always check the version number in the link tag of the HTML files (e.g., `?v=2.2`). Browser caching might prevent you from seeing your changes. Incremental versioning is recommended.
