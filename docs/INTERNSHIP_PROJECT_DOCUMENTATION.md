# Final-Year Internship Project Report
## SaffronPlate RMS — Full-Stack MERN Restaurant Management System

---

## 1. Project Introduction

**SaffronPlate RMS** is a comprehensive, cloud-ready, full-stack Restaurant Management System engineered on the **MERN stack (MongoDB Atlas, Express.js, React.js, Node.js)** enhanced with **Socket.IO** for real-time kitchen and floor synchronization. The platform unifies front-of-house dining operations, kitchen order execution, billing & GST invoicing, inventory recipe deduction, supplier procurement, staff attendance, executive reporting, and an online customer ordering & table reservation website into one cohesive web application.

---

## 2. Problem Statement

Traditional small-to-medium restaurants rely on fragmented paper KOTs (Kitchen Order Tickets), standalone billing calculators, and manual stock registers. This leads to:
- Order miscommunication between stewards and kitchen chefs.
- Double-booked tables during peak hours.
- Billing calculation mistakes, unrecorded discounts, or price mismatches.
- Zero visibility into ingredient consumption per dish, causing unexpected stockouts.
- Lack of real-time revenue and popularity insights for management.

---

## 3. Objectives

1. Automate the complete restaurant lifecycle from customer menu browsing and table reservation to kitchen preparation, billing, and stock deduction.
2. Enforce strict **Role-Based Access Control (RBAC)** across 6 user roles (`Admin`, `Manager`, `Chef`, `Waiter`, `Cashier`, `Customer`).
3. Ensure financial accuracy via authoritative **backend-computed pricing, 5% GST, and historical order price snapshots**.
4. Synchronize order creation and preparation updates instantaneously using **WebSockets (Socket.IO)**.
5. Provide actionable business analytics with **PDF, Excel, and Print exports**.

---

## 4. Scope

- **Customer Portal**: Menu browsing, filtering, food reviews, shopping cart, checkout (`Dine-In`, `Takeaway`, `Delivery`), live order tracking, and conflict-free table reservation.
- **Staff Portals**: Dedicated dashboards for Admin/Manager oversight, Chef Kitchen Display System (KDS), Waiter POS & table floor management, and Cashier billing & invoice printing.
- **Back-Office Modules**: Recipe-linked inventory management, supplier purchase restocking, employee attendance tracking, and date-filtered analytical reports.

---

## 5. Existing System vs. Proposed System

| Aspect | Existing Manual / Legacy System | Proposed SaffronPlate MERN System |
| :--- | :--- | :--- |
| **Order Taking** | Paper slips carried to kitchen | Digital POS + Customer web ordering with instant Socket.IO KDS sync |
| **Table Booking** | Phone diary prone to double-booking | Automated time-slot overlap checker across table capacities |
| **Billing & Tax** | Manual calculation & handwritten bills | Server-verified subtotal, discount, 5% GST, PDF & printable invoices |
| **Inventory** | Weekly physical counting | Recipe-based automatic deduction on order completion + low-stock alerts |
| **Reporting** | End-of-month spreadsheet guesswork | Real-time MongoDB aggregations with PDF/Excel export |

---

## 6. Functional Requirements

1. **Authentication & Security**: User registration, JWT login, bcrypt password hashing, forgot/reset password flow, profile management, and account activation/deactivation.
2. **Menu & Category Management**: CRUD operations with Multer image upload, veg/non-veg classification, prep time, availability toggle, search, filter, and pagination.
3. **Order Processing**: Multi-item order creation, server-side totals, order types (`Dine-In`, `Takeaway`, `Delivery`), 7-stage status pipeline (`Pending` → `Completed` / `Cancelled`).
4. **Kitchen Display System (KDS)**: Real-time ticket cards showing items, quantities, prep times, and special cooking instructions.
5. **Table & Reservation Management**: Floor table statuses (`Available`, `Reserved`, `Occupied`, `Cleaning`), overlap detection, and automatic table release.
6. **Billing & Payments**: Payment confirmation workflow (`Cash`, `UPI`, `Card`), duplicate payment protection, refund support, and PDF invoice download.
7. **Inventory & Suppliers**: Ingredient stock levels, adjustment audit logs, recipe mappings, supplier directory, and purchase restocking.
8. **Employees & Attendance**: Staff onboarding, role assignment, and daily attendance tracking.
9. **Reports & Analytics**: Daily, weekly, monthly, yearly sales, food popularity, payments, inventory, customer, and employee reports.

---

## 7. Non-Functional Requirements

- **Security**: Passwords hashed with `bcryptjs` (salt rounds: 10); JWT Bearer token validation; price integrity enforced on server; CORS configured; no secrets committed to Git.
- **Performance**: Indexed MongoDB queries, server-side pagination, and lean aggregations.
- **Usability & Responsiveness**: Clean white surface with dark navy sidebar and orange accents; mobile-friendly drawer navigation and responsive grids.
- **Reliability**: Idempotent inventory deduction (`inventoryDeducted` flag) and duplicate payment guards.

---

## 8. Software & Hardware Requirements

### Software Requirements
- **Operating System**: Windows 10/11, macOS, or Linux
- **Runtime**: Node.js v18+ (tested on Node v24.18.0) & npm
- **Database**: MongoDB Atlas (Cloud)
- **Frontend**: React 18, Vite 6, Tailwind CSS 4
- **Tools**: VS Code, Postman, Git & GitHub, Modern Web Browser (Chrome/Edge)

### Hardware Requirements
- **Processor**: Intel Core i3 / AMD Ryzen 3 or higher
- **RAM**: Minimum 4 GB (8 GB recommended)
- **Storage**: 1 GB free disk space
- **Network**: Internet connection for MongoDB Atlas & Google Fonts/images

---

## 9. System Architecture

```mermaid
flowchart LR
  C["React + Vite Client (Customer Web & Staff Dashboards)"] -->|REST API / Axios + JWT| E["Express.js REST API (Controllers & Services)"]
  C <-->|WebSocket Events| S["Socket.IO Real-Time Server"]
  E --> S
  E -->|Mongoose ODM| M["MongoDB Atlas (14 Collections)"]
  E -->|Multer| U["Local /uploads Storage"]
```

---

## 10. Use Case Diagram

```mermaid
flowchart TD
  Admin((Admin / Manager))
  Chef((Chef))
  Waiter((Waiter))
  Cashier((Cashier))
  Customer((Customer))

  Admin --> UC1["Manage Menu, Tables, Staff, Inventory & Reports"]
  Chef --> UC2["View KDS Queue & Update Cooking Status"]
  Waiter --> UC3["Create Dine-In Orders & Manage Tables"]
  Cashier --> UC4["Generate Bills, Record Payments & Print Invoices"]
  Customer --> UC5["Browse Menu, Order Food, Track Status & Book Tables"]
```

---

## 11. Entity-Relationship (ER) Diagram (14 Models)

```mermaid
erDiagram
  User ||--o{ Order : places
  User ||--o{ Reservation : books
  User ||--o| Employee : "has profile"
  User ||--o{ Review : writes
  Category ||--o{ Food : contains
  Food ||--o{ Review : receives
  Food ||--o| Recipe : uses
  Recipe ||--o{ Ingredient : requires
  Supplier ||--o{ Ingredient : supplies
  Supplier ||--o{ Purchase : fulfills
  Table ||--o{ Order : serves
  Table ||--o{ Reservation : reserved_for
  Order ||--o{ Payment : settled_by
  Employee ||--o{ Attendance : logs
```

---

## 12. Data Flow Diagrams (DFD)

### Level 0 (Context Diagram)
```mermaid
flowchart LR
  Customer -->|"Orders, Reservations, Reviews"| RMS["SaffronPlate RMS"]
  RMS -->|"Invoices, Live Status, Confirmations"| Customer
  Staff["Admin / Chef / Waiter / Cashier"] -->|"Menu, Kitchen Updates, Payments, Stock"| RMS
  RMS -->|"KDS Tickets, Reports, Low-Stock Alerts"| Staff
```

### Level 1 (Order-to-Billing & Inventory Flow)
```mermaid
flowchart TD
  P1["1.0 Order Creation & Pricing"] -->|Save Order| DB1[(Orders)]
  P1 -->|Mark Occupied| DB2[(Tables)]
  P1 -->|Socket Emit| P2["2.0 Kitchen Display"]
  P2 -->|Status Updates| DB1
  P2 -->|Ready / Served| P3["3.0 Billing & Payment"]
  P3 -->|Confirm Paid| DB3[(Payments)]
  P3 -->|Release Table| DB2
  P3 -->|Trigger Recipe| P4["4.0 Inventory Deduction"]
  P4 -->|Deduct Stock| DB4[(Ingredients)]
```

---

## 13. Database Design (14 Mongoose Schemas)

1. **User**: `name`, `email` (unique), `password` (bcrypt hashed), `role` (6 roles), `phone`, `address`, `isActive`, `resetPasswordToken`, `lastLogin`.
2. **Category**: `name` (unique), `slug` (unique), `description`, `displayOrder`, `isActive`.
3. **Food**: `name`, `description`, `price`, `category` (ref `Category`), `image`, `isVeg`, `preparationTime`, `isAvailable`, `isFeatured`, `averageRating`, `totalReviews`.
4. **Order**: `orderNumber` (unique), `customer` (ref `User`), `table` (ref `Table`), `orderType`, `items` (price & name snapshots), `subtotal`, `taxRate`, `taxAmount`, `discountPercent`, `discountAmount`, `totalAmount`, `status`, `paymentStatus`, `inventoryDeducted`, `statusHistory`.
5. **Table**: `tableNumber` (unique), `name`, `capacity`, `location`, `status`, `currentOrder` (ref `Order`), `currentCustomer` (ref `User`).
6. **Reservation**: `reservationCode` (unique), `customer` (ref `User`), `table` (ref `Table`), `reservationDate`, `timeSlot`, `durationMinutes`, `guestCount`, `status`.
7. **Payment**: `invoiceNumber` (unique), `order` (ref `Order`), `customer` (ref `User`), `subtotal`, `taxAmount`, `discountAmount`, `amount`, `paymentMethod`, `paymentStatus`, `transactionId`, `paidAt`.
8. **Employee**: `user` (ref `User` unique), `employeeCode` (unique), `department`, `designation`, `salary`, `shift`, `status`.
9. **Ingredient**: `name` (unique), `sku`, `unit`, `currentStock`, `minStockLevel`, `costPerUnit`, `supplier` (ref `Supplier`), `stockAdjustments`.
10. **Supplier**: `name`, `companyName`, `email`, `phone`, `gstNumber`, `productsSupplied`, `isActive`.
11. **Purchase**: `purchaseNumber` (unique), `supplier` (ref `Supplier`), `items`, `totalAmount`, `purchaseDate`, `status`.
12. **Review**: `food` (ref `Food`), `customer` (ref `User`), `order` (ref `Order`), `rating`, `comment`, `isVerifiedPurchase`.
13. **Recipe**: `food` (ref `Food` unique), `ingredients` (`ingredient` ref + `quantityRequired` + `unit`).
14. **Attendance**: `employee` (ref `Employee`), `user` (ref `User`), `date`, `checkIn`, `checkOut`, `status` (unique compound index on `{ employee, date }`).

---

## 14. Module Descriptions

- **Auth & RBAC Module**: Protects all endpoints with `protect` and `authorize(...roles)`.
- **Food & Category Module**: Supports multipart Multer uploads and multi-criteria filtering.
- **POS & Order Module**: Authoritative backend pricing (`calculateOrderTotals`), preventing price tampering.
- **Kitchen Display Module**: Live Socket.IO queue for Chefs.
- **Table & Reservation Module**: Overlap calculation in minutes ensures zero double-bookings.
- **Billing & Payment Module**: Requires `confirmPayment: true` before marking `Paid`; supports PDF invoice download.
- **Inventory & Supplier Module**: Automatically deducts recipe ingredients once per completed order and auto-restocks on received supplier purchases.
- **Reports Module**: Aggregates live MongoDB data into Recharts, PDF, and Excel exports.

---

## 15. Testing Documentation

Automated end-to-end API & business-logic integration tests reside in `backend/tests/api.test.js` using Node's test runner, `supertest`, and `mongodb-memory-server`:

| Test Case | Coverage | Expected Result |
| :--- | :--- | :--- |
| TC-01 | Registration, bcrypt password hashing, forgot/reset password, login | HTTP 201/200, role forced to `Customer`, hashed password stored |
| TC-02 | Role-based access control checks | HTTP 403 when Customer/Chef attempts restricted routes |
| TC-03 | Category & Food CRUD + search & pagination | Created, listed, updated, deleted cleanly |
| TC-04 | Order creation with tampered frontend price, KDS status, payment & inventory deduction | Backend computes exact ₹609 total, releases table, deducts 0.5 kg Paneer |
| TC-05 | Table reservation & overlapping time-slot attempt | Initial booking succeeds (201), overlap rejected (409 Conflict) |
| TC-06 | Supplier purchase restock, Employee attendance, Customer history, Dashboard & Reports | Stock increments, attendance saved, live MongoDB reports returned |

---

## 16. Screenshots Checklist (For Project Report Submission)

Capture screenshots from your running application at `http://localhost:5173`:
1. Customer Website Homepage & Food Menu
2. Login Page with Role-Based Demo Selector
3. Admin Executive Dashboard (8 KPI cards + Recharts graphs)
4. Food & Category Management Grid
5. Waiter POS / Order Creation Modal
6. Chef Kitchen Display System (KDS)
7. Tables Floor Grid & Reservations List
8. Cashier Billing & PDF Tax Invoice Modal
9. Inventory Stock & Recipe Builder
10. Reports & Analytics with PDF/Excel Export

---

## 17. Live Demonstration Instructions (For College Viva)

1. Start the app with `npm run dev` from the root folder.
2. Open two browser windows side-by-side:
   - **Window 1**: Log in as **Chef** (`chef@saffronplate.com`) → opens Kitchen Display (`/chef/kitchen`).
   - **Window 2**: Browse the **Customer Website**, add *Paneer Tikka Platter* to Cart, sign in as **Customer** (`customer@saffronplate.com`), and place a Dine-In order.
3. Point out to the examiner that **Window 1 (Chef KDS)** instantly receives the order via **Socket.IO** without refreshing!
4. Click **Accept → Start Preparing → Mark Ready** in Chef KDS, then log in as **Cashier** (`cashier@saffronplate.com`) to settle the bill via UPI, print/download the **PDF Invoice**, and show how the table is automatically released and **Paneer stock** in Inventory is automatically deducted.

---

## 18. Viva Questions & Answers

**Q1. Why did you choose the MERN stack for this project?**
> MERN uses JavaScript across frontend, backend, and database JSON documents, enabling rapid full-stack development, reusable validation logic, non-blocking I/O in Node.js for real-time Socket.IO events, and flexible schema modeling with Mongoose.

**Q2. How do you prevent customers from tampering with food prices or totals during checkout?**
> The frontend only sends `{ foodId, quantity, specialInstructions }`. In `backend/services/orderService.js`, the backend queries authoritative prices directly from MongoDB's `Food` collection and computes subtotal, discount, 5% GST, and grand total on the server.

**Q3. Why do you store `name` and `price` snapshots inside `Order.items` instead of only referencing `Food`?**
> Menu prices change over time. Storing item name and price snapshots inside `Order.items` guarantees that historical invoices and financial reports remain 100% accurate even if a dish price is updated or deleted later.

**Q4. How does your system prevent double-booking of restaurant tables?**
> `reservationController.js` converts `timeSlot` (`HH:mm`) into minutes and checks existing active reservations (`Pending`, `Confirmed`, `Seated`) on the same table and date for any time interval overlap (`startA < endB && startB < endA`), returning HTTP `409 Conflict` if an overlap exists.

**Q5. How is inventory integrated with orders?**
> Each dish can have a `Recipe` mapping ingredients and quantities per serving. When an order reaches `Completed`, `deductInventoryForOrder()` deducts the exact ingredient amounts, logs an audit entry in `Ingredient.stockAdjustments`, sets `order.inventoryDeducted = true` for idempotency, and emits a Socket.IO low-stock alert if stock drops below `minStockLevel`.

**Q6. How do you ensure a bill cannot be marked Paid twice or without confirmation?**
> `paymentController.js` checks for an existing `Paid` payment on the order (returning HTTP `409` if already paid) and requires `confirmPayment === true` before setting `paymentStatus` to `Paid`.

---

## 19. Future Scope

- Integration with live Razorpay/Stripe payment webhooks.
- QR-code self-ordering per dining table.
- Automated WhatsApp/SMS notifications for reservation reminders and order ready alerts.
- Multi-branch franchise management with centralized kitchen analytics.

---

## 20. Conclusion

SaffronPlate RMS successfully demonstrates an end-to-end, industry-aligned MERN application solving real-world restaurant operational challenges through clean MVC architecture, secure JWT RBAC, real-time Socket.IO communication, and MongoDB-backed analytics.

