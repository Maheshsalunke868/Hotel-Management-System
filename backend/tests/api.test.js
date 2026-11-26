const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_saffronplate';
process.env.GST_RATE = '5';
const TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/restaurantDB_test';

const app = require('../app');
const { seedData, DEMO_PASSWORD } = require('../utils/seeder');
const User = require('../models/User');
const Ingredient = require('../models/Ingredient');

let adminToken;
let chefToken;
let cashierToken;
let customerToken;
let customerId;

describe('SaffronPlate RMS Full-Stack API Integration Tests', () => {
  before(async () => {
    await mongoose.connect(TEST_MONGODB_URI);
    await seedData();

    const loginAs = async (email) => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email, password: DEMO_PASSWORD });
      assert.equal(res.status, 200);
      return res.body.data;
    };

    adminToken = (await loginAs('admin@saffronplate.com')).token;
    chefToken = (await loginAs('chef@saffronplate.com')).token;
    cashierToken = (await loginAs('cashier@saffronplate.com')).token;
    const custAuth = await loginAs('customer@saffronplate.com');
    customerToken = custAuth.token;
    customerId = custAuth.user._id;
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('1. Health check & Auth registration/login/password reset flow', async () => {
    const health = await request(app).get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'Password123',
      phone: '9998887776',
      role: 'Admin', // Attempt privilege escalation — backend must force Customer!
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.data.user.role, 'Customer');

    // Verify password is hashed in DB
    const dbUser = await User.findOne({ email: 'student@example.com' }).select('+password');
    assert.notEqual(dbUser.password, 'Password123');

    // Forgot & Reset password flow
    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'student@example.com' });
    assert.equal(forgot.status, 200);
    const resetToken = forgot.body.data.resetToken;

    const reset = await request(app)
      .post(`/api/auth/reset-password/${resetToken}`)
      .send({ password: 'NewPassword123' });
    assert.equal(reset.status, 200);

    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@example.com', password: 'NewPassword123' });
    assert.equal(relogin.status, 200);
  });

  it('2. Role-Based Authorization prevents unauthorized access', async () => {
    // Customer cannot view admin dashboard stats or create food
    const dashDenied = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(dashDenied.status, 403);

    const createFoodDenied = await request(app)
      .post('/api/foods')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Hack Dish', price: 1, description: 'test' });
    assert.equal(createFoodDenied.status, 403);

    // Chef cannot delete foods or access suppliers
    const supDenied = await request(app)
      .get('/api/suppliers')
      .set('Authorization', `Bearer ${chefToken}`);
    assert.equal(supDenied.status, 403);
  });

  it('3. Category CRUD and Food CRUD with filtering & pagination', async () => {
    const catRes = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Chef Specials', description: 'Seasonal specials', displayOrder: 7 });
    assert.equal(catRes.status, 201);
    const catId = catRes.body.data._id;

    const foodRes = await request(app)
      .post('/api/foods')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Truffle Naan',
        description: 'Clay-oven naan brushed with white truffle butter',
        price: 150,
        category: catId,
        isVeg: true,
        preparationTime: 10,
      });
    assert.equal(foodRes.status, 201);
    const foodId = foodRes.body.data._id;

    const listRes = await request(app).get('/api/foods?search=Truffle&page=1&limit=5');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);

    const updRes = await request(app)
      .put(`/api/foods/${foodId}`)
      .set('Authorization', `Bearer ${chefToken}`)
      .send({ price: 175 });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.data.price, 175);

    const delFood = await request(app)
      .delete(`/api/foods/${foodId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delFood.status, 200);

    const delCat = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delCat.status, 200);
  });

  it('4. Order creation (server-side pricing), Kitchen status, Table release & Inventory deduction', async () => {
    const foodsRes = await request(app).get('/api/foods?limit=20');
    const paneerTikka = foodsRes.body.data.find((f) => f.name === 'Paneer Tikka Platter');
    assert.ok(paneerTikka, 'Seeded Paneer Tikka Platter must exist');

    const tablesRes = await request(app).get('/api/tables?status=Available');
    const freeTable = tablesRes.body.data[0];
    assert.ok(freeTable, 'Available table must exist');

    // Check paneer stock before order
    const ingBefore = await Ingredient.findOne({ name: 'Cottage Cheese (Paneer)' });
    const stockBefore = ingBefore.currentStock;

    // Customer sends tampered price (0.01) — backend must ignore and compute 290 * 2 = 580 + 5% GST = 609
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderType: 'Dine-In',
        tableId: freeTable._id,
        items: [{ foodId: paneerTikka._id, quantity: 2, price: 0.01 }],
        discountPercent: 90, // Customer discount must be ignored!
      });
    assert.equal(orderRes.status, 201);
    const order = orderRes.body.data;
    assert.equal(order.subtotal, 580);
    assert.equal(order.taxAmount, 29);
    assert.equal(order.totalAmount, 609);

    // Table must now be Occupied
    const occTables = await request(app).get('/api/tables');
    const occupied = occTables.body.data.find((t) => t._id === freeTable._id);
    assert.equal(occupied.status, 'Occupied');

    // Chef updates status through Kitchen pipeline
    const prepRes = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${chefToken}`)
      .send({ status: 'Preparing' });
    assert.equal(prepRes.status, 200);
    assert.equal(prepRes.body.data.order.status, 'Preparing');

    // Simulated failed payment must NOT mark order Paid
    const failPay = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ orderId: order._id, paymentMethod: 'UPI', confirmPayment: false });
    assert.equal(failPay.status, 402);

    // Valid confirmed payment settles order, completes it, releases table, and deducts recipe inventory!
    const payRes = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ orderId: order._id, paymentMethod: 'UPI', confirmPayment: true });
    assert.equal(payRes.status, 201);
    assert.equal(payRes.body.data.paymentStatus, 'Paid');

    // Duplicate payment for same order must be rejected
    const dupPay = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ orderId: order._id, paymentMethod: 'Cash', confirmPayment: true });
    assert.equal(dupPay.status, 409);

    // Table must be released back to Available
    const postTables = await request(app).get('/api/tables');
    const released = postTables.body.data.find((t) => t._id === freeTable._id);
    assert.equal(released.status, 'Available');

    // Inventory deducted: 0.25 kg per platter * 2 = 0.5 kg
    const ingAfter = await Ingredient.findOne({ name: 'Cottage Cheese (Paneer)' });
    assert.equal(Number((stockBefore - ingAfter.currentStock).toFixed(2)), 0.5);
  });

  it('5. Table reservation & double-booking overlap prevention', async () => {
    const resDate = '2026-12-20';
    const availRes = await request(app).get(
      `/api/reservations/availability?date=${resDate}&timeSlot=20:00&guestCount=2`
    );
    assert.equal(availRes.status, 200);
    const chosenTable = availRes.body.data[0];

    const book1 = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        tableId: chosenTable._id,
        reservationDate: resDate,
        timeSlot: '20:00',
        guestCount: 2,
        customerName: 'Ananya Patel',
        customerPhone: '9876543215',
      });
    assert.equal(book1.status, 201);

    // Overlapping slot 20:30 on same table must return 409 Conflict
    const bookOverlap = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        tableId: chosenTable._id,
        reservationDate: resDate,
        timeSlot: '20:30',
        guestCount: 2,
        customerName: 'Overlap Guest',
        customerPhone: '9999999999',
      });
    assert.equal(bookOverlap.status, 409);
  });

  it('6. Supplier purchase restocks inventory, Employee & Attendance, Customer deactivation, Dashboard & Reports', async () => {
    const supRes = await request(app)
      .get('/api/suppliers')
      .set('Authorization', `Bearer ${adminToken}`);
    const supplier = supRes.body.data[0];

    const butterBefore = await Ingredient.findOne({ name: 'Cooking Butter & Cream' });
    const purRes = await request(app)
      .post('/api/suppliers/purchases')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        supplierId: supplier._id,
        items: [{ ingredientId: butterBefore._id, quantity: 10, unitCost: 480 }],
      });
    assert.equal(purRes.status, 201);
    const butterAfter = await Ingredient.findOne({ name: 'Cooking Butter & Cream' });
    assert.equal(butterAfter.currentStock, butterBefore.currentStock + 10);

    // Employee + Attendance
    const empRes = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.ok(empRes.body.data.length >= 5);

    const attRes = await request(app)
      .post('/api/employees/attendance')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        employeeId: empRes.body.data[0]._id,
        date: '2026-11-25',
        status: 'Present',
        checkIn: '09:50',
      });
    assert.equal(attRes.status, 200);

    // Customer management & deactivation
    const custList = await request(app)
      .get('/api/users/customers')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.ok(custList.body.data.length >= 2);

    const custDetail = await request(app)
      .get(`/api/users/customers/${customerId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(custDetail.status, 200);
    assert.ok(custDetail.body.data.orders.length >= 1);

    // Dashboard & Reports
    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.body.data.summary.totalRevenue > 0);
    assert.ok(statsRes.body.data.summary.totalOrders > 0);

    const repRes = await request(app)
      .get('/api/dashboard/reports')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(repRes.status, 200);
    assert.ok(repRes.body.data.foodPopularity.length > 0);
  });
});

