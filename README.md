# SaffronPlate RMS — Complete Full-Stack MERN Restaurant Management System

A production-ready, role-based **Restaurant Management System (RMS)** built with **MongoDB, Express.js, React.js (Vite + Tailwind CSS), Node.js, and Socket.IO**. Designed for final-year college internship demonstration and viva evaluation.

---

## Key Features

- **6 Role-Based Portals**: `Admin`, `Manager`, `Chef`, `Waiter`, `Cashier`, and `Customer` with strict JWT authentication, bcrypt password hashing, and role-protected routes.
- **Executive Dashboard (Live MongoDB Aggregations)**: Total revenue, total orders, customers, employees, food items, available tables, pending/completed orders, daily/weekly/monthly Recharts visualizations, popular dishes, recent orders, and activity log.
- **Food & Category Management**: Full CRUD, Multer image upload (`backend/uploads/`) or URL, Veg/Non-Veg classification, preparation time, availability toggle, search, category/price filters, and pagination.
- **POS & Order Management**: Create Dine-In, Takeaway, and Delivery orders; automatic server-side subtotal, 5% GST, and discount calculation (prices from frontend are never trusted); real-time Socket.IO status updates.
- **Chef Kitchen Display System (KDS)**: Real-time incoming order tickets, preparation times, special cooking instructions, and status workflow (`Pending → Confirmed → Preparing → Ready → Served`).
- **Tables & Reservations**: Live dining floor grid (`Available`, `Reserved`, `Occupied`, `Cleaning`), double-booking overlap prevention, and automatic table release upon order completion.
- **Billing & Payments**: Cash, UPI, and Card payment recording (explicit confirmation required; simulated failures supported; duplicate payments prevented), printable A4/thermal tax invoices, and PDF download (`jsPDF`).
- **Inventory, Recipes & Suppliers**: Ingredient stock tracking, low-stock alerts, stock adjustment history, recipe mapping with automatic ingredient deduction on completed orders, supplier management, and purchase restocking.
- **Employee & Attendance Management**: Staff onboarding with role assignment, shift & salary tracking, and daily attendance marking.
- **Reports & Analytics**: Date-filtered Daily, Weekly, Monthly, and Yearly sales reports, food popularity, payment method breakdown, inventory valuation, customer & attendance reports with **PDF**, **Excel (.xlsx)**, and **Print** exports.
- **Customer Website**: Home, Food Menu, Food Details + Verified Ratings & Reviews, Cart, Checkout, My Orders (live tracking), Table Reservation, My Profile, About Us, Contact Us.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS v4, React Router DOM v7, Axios, Lucide React, Recharts, Socket.IO Client, jsPDF, SheetJS (`xlsx`), React Hot Toast |
| **Backend** | Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, `socket.io`, `cors`, `dotenv` |
| **Database** | MongoDB Atlas (14 Mongoose models) |
| **Testing** | Node Test Runner (`node:test`), Supertest, `mongodb-memory-server` |

---

## Project Structure

```text
Hotel-Management-System/
├── backend/
│   ├── config/          # MongoDB Atlas connection
│   ├── controllers/     # 12 MVC controllers
│   ├── middleware/      # Auth, RBAC, Multer upload, Error handling
│   ├── models/          # 14 Mongoose schemas
│   ├── routes/          # Express REST API routers
│   ├── services/        # Order pricing & inventory deduction services
│   ├── tests/           # Automated Supertest integration suite
│   ├── uploads/         # Uploaded food images
│   ├── utils/           # Seeder, response formatter, code generators
│   ├── app.js           # Express app configuration
│   ├── server.js        # HTTP + Socket.IO entrypoint
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # common/ and layout/
│   │   ├── context/     # AuthContext, CartContext, SocketContext
│   │   ├── pages/       # admin/, manager/, chef/, waiter/, cashier/, customer/, auth/
│   │   ├── services/    # Axios API client
│   │   ├── utils/       # Formatters & image resolvers
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
├── docs/
│   └── INTERNSHIP_PROJECT_DOCUMENTATION.md
├── package.json         # Root concurrently scripts
└── README.md
```

---

## MongoDB Setup Instructions (MongoDB Compass / Local MongoDB)

1. Ensure your local **MongoDB Server** is running (`127.0.0.1:27017`) and open **MongoDB Compass** connected to `mongodb://127.0.0.1:27017`.
2. Verify `backend/.env` contains:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/restaurantDB
   JWT_SECRET=replace_with_a_long_random_secret
   JWT_EXPIRE=7d
   CLIENT_URL=http://localhost:5173
   GST_RATE=5
   ```
3. Once seeded (`npm run seed`), refresh **MongoDB Compass** to inspect the `restaurantDB` database and all 14 collections (`users`, `categories`, `foods`, `orders`, `tables`, `reservations`, `payments`, `employees`, `ingredients`, `suppliers`, `purchases`, `reviews`, `recipes`, `attendances`).

---

## Installation & Running the Project

From the project root directory (`Hotel-Management-System`):

1. **Install all dependencies** (root, backend, and frontend):
   ```bash
   npm run install-all
   ```

2. **Seed sample data** (creates demo users for all 6 roles, categories, 12 dishes, 8 tables, ingredients, recipes, suppliers, orders, payments, and reservations):
   ```bash
   npm run seed
   ```

3. **Start both Backend (`http://localhost:5000`) and Frontend (`http://localhost:5173`) together**:
   ```bash
   npm run dev
   ```

4. **Run automated integration tests**:
   ```bash
   npm test
   ```

---

## Demo Account Credentials

All seeded demo accounts use the password: **`Demo@1234`** (also clickable directly on the Login page).

| Role | Email | Portal Landing Route |
| :--- | :--- | :--- |
| **Admin** | `admin@saffronplate.com` | `/admin/dashboard` |
| **Manager** | `manager@saffronplate.com` | `/manager/dashboard` |
| **Chef** | `chef@saffronplate.com` | `/chef/kitchen` |
| **Waiter** | `waiter@saffronplate.com` | `/waiter/orders` |
| **Cashier** | `cashier@saffronplate.com` | `/cashier/billing` |
| **Customer** | `customer@saffronplate.com` | `/` (Customer Website) |

---

## REST API Reference Summary

Base URL: `http://localhost:5000/api`

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `PUT /profile`, `PUT /change-password`, `POST /forgot-password`, `POST /reset-password/:token`
- **Users (`/api/users`)**: `GET /customers`, `GET /customers/:id`, `PUT /customers/:id`, `PATCH /:id/status`
- **Categories (`/api/categories`)**: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Foods (`/api/foods`)**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/reviews`
- **Tables (`/api/tables`)**: `GET /`, `POST /`, `PUT /:id`, `PATCH /:id/release`, `DELETE /:id`
- **Reservations (`/api/reservations`)**: `GET /availability`, `GET /`, `POST /`, `PATCH /:id/status`
- **Orders (`/api/orders`)**: `GET /`, `GET /kitchen`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`
- **Payments (`/api/payments`)**: `GET /`, `POST /`, `GET /invoice/:orderId`, `PATCH /:id/refund`
- **Inventory (`/api/inventory`)**: `GET /ingredients`, `POST /ingredients`, `PUT /ingredients/:id`, `PATCH /ingredients/:id/adjust`, `DELETE /ingredients/:id`, `GET /recipes`, `POST /recipes`, `DELETE /recipes/:id`
- **Suppliers (`/api/suppliers`)**: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /purchases`, `POST /purchases`
- **Employees (`/api/employees`)**: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /attendance`, `POST /attendance`
- **Dashboard & Reports (`/api/dashboard`)**: `GET /stats`, `GET /reports`

