# PetPal – Smart Pet Care & Adoption Platform 🐾

A complete, responsive, multi-page pet care, adoption, veterinary booking, and pet marketplace web application built using **only plain HTML, CSS, and vanilla JavaScript** with `localStorage` persistence—zero frameworks, zero npm dependencies, and zero build steps.

---

## Setup & Running Locally

### Option 1: Open Directly in Browser
Simply double-click `index.html` (or open it via `file:///.../index.html` in Chrome, Edge, or Firefox).

### Option 2: Serve as Static Files
Using Python:
```bash
python -m http.server 8080
```
Then open `http://localhost:8080`.

### Option 3: Run with Docker (`nginx:alpine`)
```bash
docker build -t petpal-web .
docker run -d -p 8080:80 --name petpal petpal-web
```
Then open `http://localhost:8080`.

---

## Demo Logins

On first load, `js/storage.js` automatically seeds 12 pets (8 approved, 3 pending approval, 1 rejected with feedback), 8 shop products, 6 vet specialists, 3 lost/found posts, sample health records, and the following demo accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@petpal.com` | `admin123` |
| **Pet Owner (1)** | `owner@petpal.com` | `owner123` |
| **Pet Owner (2)** | `owner2@petpal.com` | `owner123` |
| **Seller (1)** | `seller@petpal.com` | `seller123` |
| **Seller (2)** | `seller2@petpal.com` | `seller123` |
| **Adopter / Buyer** | Register a new account via `register.html` | *(your choice, min 6 chars)* |

---

## Features

1. **Authentication & Role Protection (`js/auth.js`)**
   - Registration with validation, duplicate-email prevention, and role selection (`Pet Owner`, `Seller`, or `Adopter / Buyer`; Admin cannot be registered).
   - Session persistence in `localStorage`, role-guarded pages, blocked-user enforcement, and logout.
2. **Pet Breed Browsing & Marketplace (`js/pets.js`)**
   - Only `Approved` pets are publicly listed; new owner/seller submissions start as `Pending` until reviewed by Admin.
   - Filter by type, age, city, and price range; search by name/breed; sort by newest, price, age, or name.
   - Detailed pet view with breed characteristics, "Contact Owner" inquiry form, and owner/seller pet posting modal.
3. **Adoption Management (`js/pets.js`, `js/admin.js`)**
   - Submit adoption applications, track `Pending` / `Approved` / `Rejected` statuses.
   - Admin approval marks the pet `Adopted`, rejects other pending requests for that same pet, and notifies all applicants.
4. **Pet Health & Vaccination Tracking (`js/health.js`)**
   - Create pet health profiles and log vaccinations, deworming records, allergies, and medical history.
   - Overdue vaccinations are highlighted in red and trigger alerts.
5. **Veterinary Appointment Booking (`js/vets.js`)**
   - Browse 6 vet specialists, choose pet, date, and open time slot.
   - Real-time double-booking prevention and appointment cancellation.
6. **Pet Shop, Cart & Orders (`js/shop.js`)**
   - Category filter (`Food`, `Toys`, `Accessories`, `Grooming`) and search.
   - Cart quantity updates, simulated checkout, and order history with status tracking.
7. **Lost & Found Pets (`js/lostfound.js`)**
   - Publish lost or found alerts, filter by status and city, and mark posts as `Resolved`.
8. **Admin Moderation Dashboard (`js/admin.js`)**
   - Moderation stat cards (pending approvals, approved pets, rejected pets, owners, sellers, pending adoptions) + red badge on Pet Approvals + `<canvas>` bar chart.
   - **Pet Approvals**: Accept pending pets (`"Your pet [name] has been approved."`) or Reject with a reason, and remove approved pets with confirm dialog + poster notification.
   - **Manage Users**: Filter tabs (`All Users`, `Pet Owners`, `Sellers`, `Adopters/Buyers`), Block/Unblock accounts, and cascading user deletion with confirmation.
   - Catalog CRUD for pets, products, and order status updates.
9. **Notifications (`js/notifications.js`, `js/layout.js`)**
   - Navbar bell icon with unread counter and dropdown list, plus dedicated `notifications.html` page.
10. **Pet Owner & Seller Dashboard (`js/dashboard.js`)**
    - Sidebar overview with health profiles, listings (showing `Pending` / `Approved` / `Rejected` + rejection reason + **Edit & Resubmit**), adoption requests, upcoming appointments, vaccine alerts, orders, and lost/found posts.

---

## Folder Structure

```text
petpal/
├── .github/
│   └── workflows/
│       └── ci-cd.yml
├── css/
│   └── style.css
├── js/
│   ├── admin.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── health.js
│   ├── layout.js
│   ├── lostfound.js
│   ├── notifications.js
│   ├── pets.js
│   ├── shop.js
│   ├── storage.js
│   └── vets.js
├── index.html
├── login.html
├── register.html
├── pets.html
├── pet-detail.html
├── adopt.html
├── health.html
├── vets.html
├── products.html
├── cart.html
├── orders.html
├── lost-found.html
├── owner-dashboard.html
├── admin-dashboard.html
├── notifications.html
├── Dockerfile
├── .dockerignore
├── .gitignore
└── README.md
```
