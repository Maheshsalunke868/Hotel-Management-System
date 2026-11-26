const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Customer = require('../models/Customer');
const { syncCustomerProfile } = require('../services/customerSyncService');
const Category = require('../models/Category');
const Food = require('../models/Food');
const Table = require('../models/Table');
const Supplier = require('../models/Supplier');
const Ingredient = require('../models/Ingredient');
const Recipe = require('../models/Recipe');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Reservation = require('../models/Reservation');
const Purchase = require('../models/Purchase');
const Review = require('../models/Review');

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';

const seedData = async () => {
  console.log('[Seeder] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Customer.deleteMany({}),
    Category.deleteMany({}),
    Food.deleteMany({}),
    Table.deleteMany({}),
    Supplier.deleteMany({}),
    Ingredient.deleteMany({}),
    Recipe.deleteMany({}),
    Employee.deleteMany({}),
    Attendance.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    Reservation.deleteMany({}),
    Purchase.deleteMany({}),
    Review.deleteMany({}),
  ]);

  console.log('[Seeder] Creating demo users for all 6 roles...');
  const users = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'admin@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Admin',
      phone: '+91 98765 43210',
      address: '101 Saffron Tower, MG Road, Bengaluru',
    },
    {
      name: 'Priya Nair',
      email: 'manager@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Manager',
      phone: '+91 98765 43211',
      address: '24 Indiranagar 2nd Stage, Bengaluru',
    },
    {
      name: 'Vikram Kapoor',
      email: 'chef@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Chef',
      phone: '+91 98765 43212',
      address: '88 Koramangala 4th Block, Bengaluru',
    },
    {
      name: 'Rohan Verma',
      email: 'waiter@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Waiter',
      phone: '+91 98765 43213',
      address: '12 HSR Layout Sector 2, Bengaluru',
    },
    {
      name: 'Sneha Iyer',
      email: 'cashier@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Cashier',
      phone: '+91 98765 43214',
      address: '45 Jayanagar 3rd Block, Bengaluru',
    },
    {
      name: 'Ananya Patel',
      email: 'customer@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Customer',
      phone: '+91 98765 43215',
      address: '77 Whitefield Main Road, Bengaluru',
    },
    {
      name: 'Kabir Mehta',
      email: 'kabir.customer@saffronplate.com',
      password: DEMO_PASSWORD,
      role: 'Customer',
      phone: '+91 98111 22334',
      address: '19 Sadashivanagar, Bengaluru',
    },
  ]);

  const [adminUser, managerUser, chefUser, waiterUser, cashierUser, customer1, customer2] = users;

  await syncCustomerProfile(customer1);
  await syncCustomerProfile(customer2);

  console.log('[Seeder] Creating employee records & attendance...');
  const employees = await Employee.create([
    {
      user: adminUser._id,
      employeeCode: 'EMP-101',
      department: 'Management',
      designation: 'System Administrator & Owner',
      salary: 85000,
      shift: 'Full-Day (10:00-22:00)',
      emergencyContact: '+91 99000 11101',
      address: adminUser.address,
    },
    {
      user: managerUser._id,
      employeeCode: 'EMP-102',
      department: 'Management',
      designation: 'Floor & Operations Manager',
      salary: 62000,
      shift: 'Full-Day (10:00-22:00)',
      emergencyContact: '+91 99000 11102',
      address: managerUser.address,
    },
    {
      user: chefUser._id,
      employeeCode: 'EMP-103',
      department: 'Kitchen',
      designation: 'Executive Head Chef',
      salary: 58000,
      shift: 'Morning (08:00-16:00)',
      emergencyContact: '+91 99000 11103',
      address: chefUser.address,
    },
    {
      user: waiterUser._id,
      employeeCode: 'EMP-104',
      department: 'Service',
      designation: 'Senior Steward',
      salary: 28000,
      shift: 'Evening (15:00-23:00)',
      emergencyContact: '+91 99000 11104',
      address: waiterUser.address,
    },
    {
      user: cashierUser._id,
      employeeCode: 'EMP-105',
      department: 'Billing',
      designation: 'Lead POS Cashier',
      salary: 32000,
      shift: 'Full-Day (10:00-22:00)',
      emergencyContact: '+91 99000 11105',
      address: cashierUser.address,
    },
  ]);

  const todayStr = new Date().toISOString().split('T')[0];
  await Attendance.create(
    employees.map((emp, idx) => ({
      employee: emp._id,
      user: emp.user,
      date: todayStr,
      checkIn: idx === 2 ? '08:02' : '09:55',
      checkOut: '',
      status: 'Present',
      notes: 'Regular shift',
      markedBy: managerUser._id,
    }))
  );

  console.log('[Seeder] Creating categories...');
  const categories = await Category.create([
    { name: 'Starters & Appetizers', description: 'Crispy tandoori & pan-tossed starters', displayOrder: 1 },
    { name: 'Main Course', description: 'Signature Indian & continental curries', displayOrder: 2 },
    { name: 'Biryani & Rice', description: 'Slow-cooked dum biryanis & fragrant pulao', displayOrder: 3 },
    { name: 'Breads & Naan', description: 'Fresh clay-oven rotis and butter naans', displayOrder: 4 },
    { name: 'Beverages', description: 'Craft mocktails, lassi & fresh coolers', displayOrder: 5 },
    { name: 'Desserts', description: 'Traditional sweets & plated desserts', displayOrder: 6 },
  ]);

  const [catStarters, catMain, catBiryani, catBreads, catBeverages, catDesserts] = categories;

  console.log('[Seeder] Creating food menu items...');
  const foods = await Food.create([
    {
      name: 'Paneer Tikka Platter',
      description: 'Char-grilled cottage cheese cubes marinated in hung curd, Kashmiri chilli, and aromatic spices.',
      price: 290,
      category: catStarters._id,
      image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 18,
      isFeatured: true,
      tags: ['tandoori', 'bestseller', 'spicy'],
      averageRating: 4.8,
      totalReviews: 2,
    },
    {
      name: 'Crispy Tandoori Chicken Wings',
      description: 'Smoky clay-oven chicken wings glazed with spiced garlic butter and mint chutney.',
      price: 340,
      category: catStarters._id,
      image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=600&auto=format&fit=crop',
      isVeg: false,
      preparationTime: 20,
      isFeatured: true,
      tags: ['grill', 'chef-special'],
      averageRating: 4.6,
      totalReviews: 1,
    },
    {
      name: 'Butter Chicken Masala',
      description: 'Tender tandoori chicken simmered in rich velvety tomato, fenugreek, and butter gravy.',
      price: 420,
      category: catMain._id,
      image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop',
      isVeg: false,
      preparationTime: 22,
      isFeatured: true,
      tags: ['signature', 'creamy'],
      averageRating: 4.9,
      totalReviews: 2,
    },
    {
      name: 'Paneer Butter Masala',
      description: 'Soft paneer cubes cooked in slow-simmered cashew-tomato makhani sauce.',
      price: 360,
      category: catMain._id,
      image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 18,
      isFeatured: true,
      tags: ['popular', 'vegetarian'],
      averageRating: 4.7,
      totalReviews: 1,
    },
    {
      name: 'Dal Makhani Heritage',
      description: '24-hour slow-cooked black lentils finished with white butter and cream.',
      price: 310,
      category: catMain._id,
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 15,
      isFeatured: false,
      tags: ['classic', 'comfort'],
    },
    {
      name: 'Hyderabadi Chicken Dum Biryani',
      description: 'Long-grain aged basmati rice layered with saffron-infused spiced chicken and caramelized onions.',
      price: 390,
      category: catBiryani._id,
      image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop',
      isVeg: false,
      preparationTime: 25,
      isFeatured: true,
      tags: ['dum', 'bestseller'],
      averageRating: 4.8,
      totalReviews: 1,
    },
    {
      name: 'Subz Zafrani Biryani',
      description: 'Seasonal vegetables and paneer cooked under dum with rose water, mint, and basmati rice.',
      price: 320,
      category: catBiryani._id,
      image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 22,
      tags: ['aromatic', 'veg'],
    },
    {
      name: 'Garlic Butter Naan',
      description: 'Crisp-soft tandoori flatbread brushed with roasted garlic butter and fresh coriander.',
      price: 85,
      category: catBreads._id,
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 8,
      tags: ['bread', 'tandoor'],
    },
    {
      name: 'Mango Mint Lassi',
      description: 'Chilled Alphonso mango yogurt smoothie topped with crushed pistachios.',
      price: 140,
      category: catBeverages._id,
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 5,
      tags: ['refreshing', 'chilled'],
    },
    {
      name: 'Classic Masala Chaas',
      description: 'Spiced buttermilk infused with roasted cumin, ginger, and curry leaves.',
      price: 90,
      category: catBeverages._id,
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 5,
      tags: ['cooling'],
    },
    {
      name: 'Saffron Gulab Jamun',
      description: 'Warm khoya dumplings soaked in cardamom-saffron sugar syrup, served with rabri.',
      price: 160,
      category: catDesserts._id,
      image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 10,
      isFeatured: true,
      tags: ['sweet', 'warm'],
    },
    {
      name: 'Belgian Chocolate Lava Cake',
      description: 'Warm dark chocolate cake with a molten center and vanilla bean gelato.',
      price: 220,
      category: catDesserts._id,
      image: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=600&auto=format&fit=crop',
      isVeg: true,
      preparationTime: 14,
      tags: ['dessert', 'chocolate'],
    },
  ]);

  console.log('[Seeder] Creating restaurant tables...');
  const tables = await Table.create([
    { tableNumber: 'T-01', name: 'Window Cozy 2', capacity: 2, location: 'Window Side', status: 'Available' },
    { tableNumber: 'T-02', name: 'Window Cozy 4', capacity: 4, location: 'Window Side', status: 'Occupied' },
    { tableNumber: 'T-03', name: 'Center Hall A', capacity: 4, location: 'Main Hall', status: 'Available' },
    { tableNumber: 'T-04', name: 'Center Hall B', capacity: 6, location: 'Main Hall', status: 'Reserved' },
    { tableNumber: 'T-05', name: 'Family Booth', capacity: 6, location: 'Main Hall', status: 'Available' },
    { tableNumber: 'T-06', name: 'Garden Patio 1', capacity: 4, location: 'Outdoor Patio', status: 'Available' },
    { tableNumber: 'T-07', name: 'Garden Patio 2', capacity: 2, location: 'Outdoor Patio', status: 'Cleaning' },
    { tableNumber: 'T-08', name: 'Saffron VIP', capacity: 8, location: 'VIP Lounge', status: 'Available' },
  ]);

  console.log('[Seeder] Creating suppliers, ingredients, recipes & purchases...');
  const suppliers = await Supplier.create([
    {
      name: 'Rajesh Kulkarni',
      companyName: 'FreshFarm Dairy & Agro Pvt Ltd',
      email: 'orders@freshfarmdairy.in',
      phone: '+91 98220 11223',
      address: 'APMC Market Yard, Bengaluru',
      gstNumber: '29AABCF1234D1Z5',
      productsSupplied: ['Paneer', 'Fresh Cream', 'Butter', 'Yogurt'],
    },
    {
      name: 'Mohammed Siddiqui',
      companyName: 'Royal Spice & Grain Traders',
      email: 'sales@royalspices.in',
      phone: '+91 98450 33445',
      address: 'KR Market Wholesale Lane, Bengaluru',
      gstNumber: '29AADCR5678E1Z2',
      productsSupplied: ['Basmati Rice', 'Kashmiri Chilli', 'Saffron', 'Whole Spices'],
    },
    {
      name: 'Suresh Gowda',
      companyName: 'Prime Meats & Produce Co.',
      email: 'supply@primemeats.in',
      phone: '+91 97400 77889',
      address: 'Electronic City Cold Chain, Bengaluru',
      gstNumber: '29AAECP9012F1Z9',
      productsSupplied: ['Chicken Breast', 'Tomatoes', 'Onions', 'Refined Flour'],
    },
  ]);

  const [supDairy, supSpice, supPrime] = suppliers;

  const ingredients = await Ingredient.create([
    {
      name: 'Cottage Cheese (Paneer)',
      sku: 'ING-PNR-01',
      unit: 'kg',
      currentStock: 24,
      minStockLevel: 6,
      costPerUnit: 320,
      supplier: supDairy._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Chicken Boneless & Curry Cut',
      sku: 'ING-CHK-02',
      unit: 'kg',
      currentStock: 30,
      minStockLevel: 8,
      costPerUnit: 260,
      supplier: supPrime._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Aged Basmati Rice',
      sku: 'ING-RIC-03',
      unit: 'kg',
      currentStock: 45,
      minStockLevel: 12,
      costPerUnit: 115,
      supplier: supSpice._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Fresh Tomatoes',
      sku: 'ING-TOM-04',
      unit: 'kg',
      currentStock: 18,
      minStockLevel: 10,
      costPerUnit: 45,
      supplier: supPrime._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Cooking Butter & Cream',
      sku: 'ING-BTR-05',
      unit: 'kg',
      currentStock: 4, // Intentionally low stock to demonstrate low-stock alerts!
      minStockLevel: 5,
      costPerUnit: 480,
      supplier: supDairy._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Refined Flour (Maida)',
      sku: 'ING-FLR-06',
      unit: 'kg',
      currentStock: 28,
      minStockLevel: 8,
      costPerUnit: 42,
      supplier: supPrime._id,
      lastRestockedAt: new Date(),
    },
    {
      name: 'Alphonso Mango Pulp',
      sku: 'ING-MNG-07',
      unit: 'l',
      currentStock: 12,
      minStockLevel: 4,
      costPerUnit: 210,
      supplier: supDairy._id,
      lastRestockedAt: new Date(),
    },
  ]);

  const [ingPaneer, ingChicken, ingRice, ingTomato, ingButter, ingFlour, ingMango] = ingredients;

  await Recipe.create([
    {
      food: foods[0]._id, // Paneer Tikka Platter
      ingredients: [
        { ingredient: ingPaneer._id, quantityRequired: 0.25, unit: 'kg' },
        { ingredient: ingButter._id, quantityRequired: 0.04, unit: 'kg' },
      ],
      notes: 'Standard 250g paneer portion per platter',
      updatedBy: chefUser._id,
    },
    {
      food: foods[2]._id, // Butter Chicken Masala
      ingredients: [
        { ingredient: ingChicken._id, quantityRequired: 0.3, unit: 'kg' },
        { ingredient: ingTomato._id, quantityRequired: 0.2, unit: 'kg' },
        { ingredient: ingButter._id, quantityRequired: 0.08, unit: 'kg' },
      ],
      notes: '300g chicken with rich tomato butter gravy',
      updatedBy: chefUser._id,
    },
    {
      food: foods[3]._id, // Paneer Butter Masala
      ingredients: [
        { ingredient: ingPaneer._id, quantityRequired: 0.22, unit: 'kg' },
        { ingredient: ingTomato._id, quantityRequired: 0.18, unit: 'kg' },
        { ingredient: ingButter._id, quantityRequired: 0.06, unit: 'kg' },
      ],
      updatedBy: chefUser._id,
    },
    {
      food: foods[5]._id, // Hyderabadi Chicken Dum Biryani
      ingredients: [
        { ingredient: ingChicken._id, quantityRequired: 0.28, unit: 'kg' },
        { ingredient: ingRice._id, quantityRequired: 0.25, unit: 'kg' },
        { ingredient: ingButter._id, quantityRequired: 0.04, unit: 'kg' },
      ],
      updatedBy: chefUser._id,
    },
    {
      food: foods[7]._id, // Garlic Butter Naan
      ingredients: [
        { ingredient: ingFlour._id, quantityRequired: 0.12, unit: 'kg' },
        { ingredient: ingButter._id, quantityRequired: 0.02, unit: 'kg' },
      ],
      updatedBy: chefUser._id,
    },
    {
      food: foods[8]._id, // Mango Mint Lassi
      ingredients: [{ ingredient: ingMango._id, quantityRequired: 0.15, unit: 'l' }],
      updatedBy: chefUser._id,
    },
  ]);

  await Purchase.create([
    {
      purchaseNumber: 'PUR-261124-A101',
      supplier: supDairy._id,
      items: [
        {
          ingredient: ingPaneer._id,
          ingredientName: ingPaneer.name,
          quantity: 15,
          unit: 'kg',
          unitCost: 320,
          totalCost: 4800,
        },
        {
          ingredient: ingButter._id,
          ingredientName: ingButter.name,
          quantity: 6,
          unit: 'kg',
          unitCost: 480,
          totalCost: 2880,
        },
      ],
      totalAmount: 7680,
      invoiceRef: 'FFD-INV-902',
      status: 'Received',
      notes: 'Weekly dairy stock replenishment',
      createdBy: managerUser._id,
    },
    {
      purchaseNumber: 'PUR-261124-B204',
      supplier: supSpice._id,
      items: [
        {
          ingredient: ingRice._id,
          ingredientName: ingRice.name,
          quantity: 40,
          unit: 'kg',
          unitCost: 115,
          totalCost: 4600,
        },
      ],
      totalAmount: 4600,
      invoiceRef: 'RSG-INV-441',
      status: 'Received',
      notes: 'Basmati sack batch',
      createdBy: managerUser._id,
    },
  ]);

  console.log('[Seeder] Creating realistic orders, payments, reservations & reviews...');
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  };

  const completedOrdersData = [
    {
      orderNumber: 'ORD-261120-1001',
      customer: customer1._id,
      customerName: customer1.name,
      table: tables[0]._id,
      orderType: 'Dine-In',
      items: [
        { food: foods[0]._id, name: foods[0].name, price: 290, isVeg: true, preparationTime: 18, quantity: 1, subtotal: 290 },
        { food: foods[3]._id, name: foods[3].name, price: 360, isVeg: true, preparationTime: 18, quantity: 1, subtotal: 360 },
        { food: foods[7]._id, name: foods[7].name, price: 85, isVeg: true, preparationTime: 8, quantity: 3, subtotal: 255 },
      ],
      subtotal: 905,
      taxRate: 5,
      taxAmount: 45.25,
      discountPercent: 0,
      discountAmount: 0,
      totalAmount: 950.25,
      status: 'Completed',
      paymentStatus: 'Paid',
      createdBy: waiterUser._id,
      assignedWaiter: waiterUser._id,
      assignedChef: chefUser._id,
      inventoryDeducted: true,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      orderNumber: 'ORD-261122-1002',
      customer: customer2._id,
      customerName: customer2.name,
      orderType: 'Delivery',
      deliveryAddress: customer2.address,
      items: [
        { food: foods[2]._id, name: foods[2].name, price: 420, isVeg: false, preparationTime: 22, quantity: 2, subtotal: 840 },
        { food: foods[5]._id, name: foods[5].name, price: 390, isVeg: false, preparationTime: 25, quantity: 1, subtotal: 390 },
        { food: foods[8]._id, name: foods[8].name, price: 140, isVeg: true, preparationTime: 5, quantity: 2, subtotal: 280 },
      ],
      subtotal: 1510,
      taxRate: 5,
      taxAmount: 75.5,
      discountPercent: 10,
      discountAmount: 151,
      taxAmount: 67.95,
      totalAmount: 1426.95,
      status: 'Completed',
      paymentStatus: 'Paid',
      createdBy: customer2._id,
      assignedChef: chefUser._id,
      inventoryDeducted: true,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      orderNumber: 'ORD-261124-1003',
      customer: customer1._id,
      customerName: customer1.name,
      orderType: 'Takeaway',
      items: [
        { food: foods[5]._id, name: foods[5].name, price: 390, isVeg: false, preparationTime: 25, quantity: 2, subtotal: 780 },
        { food: foods[10]._id, name: foods[10].name, price: 160, isVeg: true, preparationTime: 10, quantity: 2, subtotal: 320 },
      ],
      subtotal: 1100,
      taxRate: 5,
      taxAmount: 55,
      discountPercent: 0,
      discountAmount: 0,
      totalAmount: 1155,
      status: 'Completed',
      paymentStatus: 'Paid',
      createdBy: cashierUser._id,
      assignedChef: chefUser._id,
      inventoryDeducted: true,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      orderNumber: 'ORD-261125-1004',
      customer: customer2._id,
      customerName: customer2.name,
      table: tables[1]._id,
      orderType: 'Dine-In',
      items: [
        { food: foods[1]._id, name: foods[1].name, price: 340, isVeg: false, preparationTime: 20, quantity: 1, subtotal: 340 },
        { food: foods[2]._id, name: foods[2].name, price: 420, isVeg: false, preparationTime: 22, quantity: 1, subtotal: 420 },
        { food: foods[7]._id, name: foods[7].name, price: 85, isVeg: true, preparationTime: 8, quantity: 2, subtotal: 170 },
      ],
      subtotal: 930,
      taxRate: 5,
      taxAmount: 46.5,
      discountPercent: 0,
      discountAmount: 0,
      totalAmount: 976.5,
      status: 'Preparing',
      paymentStatus: 'Pending',
      notes: 'Medium spice level on Butter Chicken',
      createdBy: waiterUser._id,
      assignedWaiter: waiterUser._id,
      assignedChef: chefUser._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      orderNumber: 'ORD-261125-1005',
      customer: customer1._id,
      customerName: customer1.name,
      orderType: 'Takeaway',
      items: [
        { food: foods[0]._id, name: foods[0].name, price: 290, isVeg: true, preparationTime: 18, quantity: 1, subtotal: 290 },
        { food: foods[8]._id, name: foods[8].name, price: 140, isVeg: true, preparationTime: 5, quantity: 2, subtotal: 280 },
      ],
      subtotal: 570,
      taxRate: 5,
      taxAmount: 28.5,
      discountPercent: 0,
      discountAmount: 0,
      totalAmount: 598.5,
      status: 'Pending',
      paymentStatus: 'Pending',
      notes: 'Pack chutney separately',
      createdBy: customer1._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const createdOrders = await Order.create(completedOrdersData);

  // Link active occupied table T-02 to order 1004
  await Table.findByIdAndUpdate(tables[1]._id, {
    currentOrder: createdOrders[3]._id,
    currentCustomer: customer2._id,
  });

  // Create payment records for completed orders
  await Payment.create([
    {
      invoiceNumber: 'INV-261120-9001',
      order: createdOrders[0]._id,
      customer: customer1._id,
      subtotal: 905,
      taxRate: 5,
      taxAmount: 45.25,
      discountAmount: 0,
      amount: 950.25,
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      transactionId: 'UPI-9482716253',
      paidAt: daysAgo(5),
      processedBy: cashierUser._id,
      createdAt: daysAgo(5),
    },
    {
      invoiceNumber: 'INV-261122-9002',
      order: createdOrders[1]._id,
      customer: customer2._id,
      subtotal: 1510,
      taxRate: 5,
      taxAmount: 67.95,
      discountAmount: 151,
      amount: 1426.95,
      paymentMethod: 'Card',
      paymentStatus: 'Paid',
      transactionId: 'CARD-4481920012',
      paidAt: daysAgo(3),
      processedBy: cashierUser._id,
      createdAt: daysAgo(3),
    },
    {
      invoiceNumber: 'INV-261124-9003',
      order: createdOrders[2]._id,
      customer: customer1._id,
      subtotal: 1100,
      taxRate: 5,
      taxAmount: 55,
      discountAmount: 0,
      amount: 1155,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      transactionId: 'CASH-26112403',
      paidAt: daysAgo(1),
      processedBy: cashierUser._id,
      createdAt: daysAgo(1),
    },
  ]);

  await Reservation.create([
    {
      reservationCode: 'RES-261125-001',
      customer: customer1._id,
      customerName: customer1.name,
      customerPhone: customer1.phone,
      customerEmail: customer1.email,
      table: tables[3]._id,
      reservationDate: todayStr,
      timeSlot: '20:00',
      guestCount: 5,
      status: 'Confirmed',
      specialRequests: 'Anniversary dinner setup',
      createdBy: customer1._id,
    },
    {
      reservationCode: 'RES-261126-002',
      customer: customer2._id,
      customerName: customer2.name,
      customerPhone: customer2.phone,
      customerEmail: customer2.email,
      table: tables[7]._id,
      reservationDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      timeSlot: '19:30',
      guestCount: 7,
      status: 'Confirmed',
      specialRequests: 'Corporate team dinner',
      createdBy: managerUser._id,
    },
  ]);

  await Review.create([
    {
      food: foods[0]._id,
      customer: customer1._id,
      order: createdOrders[0]._id,
      rating: 5,
      comment: 'Smoky, tender, and the mint chutney is phenomenal!',
      isVerifiedPurchase: true,
    },
    {
      food: foods[2]._id,
      customer: customer2._id,
      order: createdOrders[1]._id,
      rating: 5,
      comment: 'Best butter chicken in town. Rich gravy and generous portion.',
      isVerifiedPurchase: true,
    },
  ]);

  console.log('[Seeder] Database seeded successfully!');
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedData();
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.error('[Seeder Error]', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedData, DEMO_PASSWORD };

