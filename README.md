# Veloce Smart Assets Manager

A modern, full-stack, real-time Smart Asset Management Platform designed to track, schedule, audit, and manage high-value organizational assets (cameras, lights, audio equipment, stage props, and more). It provides a sleek user interface for consumer requests alongside a comprehensive dashboard for administrative inventory management.

---

## 🚀 Project Overview

The **Veloce Smart Assets Manager** simplifies the process of checking out organizational resources. Users (Consumers) can browse available items, check real-time availability, and reserve assets. System Administrators can approve/reject bookings, track return deadlines, view detailed usage analytics, and scan system audit logs.

Additionally, the system features a background scheduler that monitors deadlines and automatically generates alerts for overdue assets.

---

## 🛠️ Technology Stack

### Frontend
*   **React 19** – Component-based user interface structure.
*   **Vite** – Fast build tool and local development server.
*   **Tailwind CSS** – Modern, utility-first styling.
*   **Lucide React** – Clean vector icon pack.
*   **Recharts** – Custom, responsive SVG graphs for tracking utilization analytics.

### Backend
*   **Node.js & Express** – Lightweight REST API server.
*   **MongoDB & Mongoose** – Document database and object-modeling tool.
*   **MongoDB Memory Server** – Automated local database fallback (starts an in-memory MongoDB instance if no external URI is provided, making it zero-config out of the box).
*   **JSON Web Token (JWT)** – Secure stateless session authentication.
*   **Bcryptjs** – Strong password encryption.

---

## ✨ Feature List

### 👥 User Roles & Access Control
*   **Role-Based Security**: Complete route protection separating Consumer actions from Admin dashboards.
*   **JWT Auth**: Persistent token-based sessions with password hashing.

### 📦 Asset Inventory & Catalog
*   **Live Catalog**: Browse items by categories (Camera, Lighting, Audio, Props, Costumes, etc.).
*   **Status Tracking**: Assets show live quantities, availability, and active status.
*   **QR Code Utilities**: Admins can generate and display QR codes for assets to quickly look up or scan inventory details.

### 📅 Booking & Reservation Lifecycle
*   **Reservation Request**: Choose quantities and checkout duration (start and end date).
*   **Admin Approval Workflow**: Admins can transition bookings through standard lifecycles: `PENDING` ➔ `APPROVED` (or `REJECTED`) ➔ `ISSUED` (checked out) ➔ `RETURNED`.
*   **One-Click Cancellations**: Consumers can easily cancel pending reservations.

### 📊 Real-time Dashboard & Analytics (Admin Only)
*   **Utilization Metrics**: Visualization graphs detailing popular asset categories and overall utilization rates.
*   **System Activity Logs**: Audit logs tracking critical database events (bookings, status changes, inventory additions).
*   **Inventory Level Warnings**: Alerts for low-stock or critical status items.

### ⏰ Notifications & Background Scheduler
*   **Automatic Scanner**: A background daemon scans active bookings hourly.
*   **Upcoming Reminders**: Auto-generates alerts for checkouts due within 24 hours.
*   **Overdue Warnings**: Triggers high-priority flags if checkouts exceed their return deadline.

---

## ⚙️ Setup & Configuration

### Prerequisites
*   **Node.js** (v18.x or higher, tested on Node 22)
*   **npm** (v9.x or higher)

### Environment Variables
Create a `.env` file inside the `backend` directory.

Example `backend/.env`:
```env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_signature_secret
NODE_ENV=development
```
> **Note**: If `MONGODB_URI` is omitted or empty, the server automatically boots up an in-memory MongoDB instance so you can start testing immediately.

---

## 🏃 Running the Application

### 1. Backend Setup & Run
Open a terminal window and execute:
```bash
# Navigate to the backend folder
cd backend

# Install dependencies
npm install

# Start the dev server (runs on port 5001 by default)
npm run dev
```

### 2. Frontend Setup & Run
Open a separate terminal window and execute:
```bash
# Navigate to the frontend folder
cd frontend

# Install dependencies
npm install

# Start the Vite development server (runs on port 5173 by default)
npm run dev
```

Open your browser and navigate to **`http://localhost:5173`** to access the web application.

---

## 🔑 Seeding / Default Credentials

Upon first launch and successful database connection, the backend automatically seeds a default system administrator account and core inventory assets.

Use the following credentials to log in as an administrator:
*   **Admin Email**: `admin@assets.com`
*   **Admin Password**: `AdminPass123!`
