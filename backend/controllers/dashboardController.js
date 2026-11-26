const Order = require('../models/Order');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Food = require('../models/Food');
const Table = require('../models/Table');
const Ingredient = require('../models/Ingredient');
const Reservation = require('../models/Reservation');
const Attendance = require('../models/Attendance');
const { sendSuccess } = require('../utils/apiResponse');

// @desc    Get Admin/Manager dashboard live statistics from MongoDB
// @route   GET /api/dashboard/stats
// @access  Admin, Manager, Waiter, Cashier, Chef
const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      revenueAgg,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalCustomers,
      totalEmployees,
      totalFoodItems,
      availableTables,
      totalTables,
      lowStockIngredients,
      dailySalesAgg,
      weeklySalesAgg,
      monthlyRevenueAgg,
      popularItemsAgg,
      recentOrders,
      recentPayments,
      recentReservations,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
      ]),
      Order.countDocuments(),
      Order.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served'] } }),
      Order.countDocuments({ status: 'Completed' }),
      User.countDocuments({ role: 'Customer' }),
      Employee.countDocuments(),
      Food.countDocuments(),
      Table.countDocuments({ status: 'Available', isActive: true }),
      Table.countDocuments({ isActive: true }),
      Ingredient.find({ $expr: { $lte: ['$currentStock', '$minStockLevel'] } }).select(
        'name currentStock minStockLevel unit'
      ),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: { $isoWeek: '$createdAt' },
            sales: { $sum: '$totalAmount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
      ]),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.food',
            name: { $first: '$items.name' },
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 6 },
      ]),
      Order.find()
        .populate('table', 'tableNumber')
        .populate('customer', 'name')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Payment.find({ paymentStatus: 'Paid' })
        .populate('order', 'orderNumber')
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
      Reservation.find()
        .populate('table', 'tableNumber')
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
    ]);

    const dailySales = dailySalesAgg.map((d) => ({
      date: d._id,
      revenue: Number(d.revenue.toFixed(2)),
      transactions: d.transactions,
    }));

    const weeklySales = weeklySalesAgg.map((w) => ({
      week: `Week ${w._id}`,
      sales: Number(w.sales.toFixed(2)),
      orders: w.orders,
    }));

    const monthlyRevenue = monthlyRevenueAgg.map((m) => ({
      month: m._id,
      revenue: Number(m.revenue.toFixed(2)),
      count: m.count,
    }));

    // Merge real recent operational activities
    const recentActivities = [
      ...recentOrders.slice(0, 4).map((o) => ({
        id: `ord-${o._id}`,
        type: 'order',
        title: `Order ${o.orderNumber} (${o.status})`,
        detail: `${o.customerName} • ₹${o.totalAmount.toFixed(2)}`,
        timestamp: o.createdAt,
      })),
      ...recentPayments.map((p) => ({
        id: `pay-${p._id}`,
        type: 'payment',
        title: `Payment ${p.invoiceNumber} (${p.paymentMethod})`,
        detail: `₹${p.amount.toFixed(2)} settled for ${p.order?.orderNumber || 'Order'}`,
        timestamp: p.createdAt,
      })),
      ...recentReservations.map((r) => ({
        id: `res-${r._id}`,
        type: 'reservation',
        title: `Reservation ${r.reservationCode}`,
        detail: `${r.customerName} • Table ${r.table?.tableNumber || ''} (${r.reservationDate} ${r.timeSlot})`,
        timestamp: r.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    return sendSuccess(res, 200, 'Dashboard statistics fetched', {
      summary: {
        totalRevenue: Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2)),
        totalOrders,
        pendingOrders,
        completedOrders,
        totalCustomers,
        totalEmployees,
        totalFoodItems,
        availableTables,
        totalTables,
        lowStockCount: lowStockIngredients.length,
      },
      charts: {
        dailySales,
        weeklySales,
        monthlyRevenue,
      },
      popularItems: popularItemsAgg,
      lowStockIngredients,
      recentOrders,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate detailed Reports & Analytics with date range filtering
// @route   GET /api/dashboard/reports
// @access  Admin, Manager, Cashier
const getReports = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};

    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(`${startDate}T00:00:00.000Z`);
      if (endDate) dateFilter.createdAt.$lte = new Date(`${endDate}T23:59:59.999Z`);
    }

    const [
      salesByDay,
      salesByWeek,
      salesByMonth,
      salesByYear,
      ordersByStatus,
      ordersByType,
      foodPopularity,
      paymentsByMethod,
      paymentsList,
      inventoryReport,
      customerReport,
      employeeAttendance,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            tax: { $sum: '$taxAmount' },
            discount: { $sum: '$discountAmount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', ...dateFilter } },
        {
          $group: {
            _id: { $concat: [{ $toString: { $year: '$createdAt' } }, '-W', { $toString: { $isoWeek: '$createdAt' } }] },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', ...dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { ...dateFilter } },
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { ...dateFilter } },
        { $group: { _id: '$orderType', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' }, ...dateFilter } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.food',
            name: { $first: '$items.name' },
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { quantitySold: -1 } },
      ]),
      Payment.aggregate([
        { $match: { paymentStatus: 'Paid', ...dateFilter } },
        { $group: { _id: '$paymentMethod', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.find({ ...dateFilter })
        .populate('order', 'orderNumber orderType customerName')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Ingredient.find().populate('supplier', 'companyName').sort({ name: 1 }).lean(),
      Order.aggregate([
        { $match: { customer: { $ne: null }, ...dateFilter } },
        {
          $group: {
            _id: '$customer',
            customerName: { $first: '$customerName' },
            ordersCount: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
          },
        },
        { $sort: { totalSpent: -1 } },
        { $limit: 20 },
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: '$employee',
            present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
            halfDay: { $sum: { $cond: [{ $eq: ['$status', 'Half-Day'] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
            leave: { $sum: { $cond: [{ $eq: ['$status', 'Leave'] }, 1, 0] } },
            totalRecords: { $sum: 1 },
          },
        },
      ]),
    ]);

    const employees = await Employee.find().populate('user', 'name email role').lean();
    const attMap = new Map(employeeAttendance.map((a) => [String(a._id), a]));
    const employeeReport = employees.map((emp) => ({
      _id: emp._id,
      employeeCode: emp.employeeCode,
      name: emp.user?.name || 'N/A',
      role: emp.user?.role || 'Staff',
      department: emp.department,
      status: emp.status,
      attendance: attMap.get(String(emp._id)) || {
        present: 0,
        absent: 0,
        halfDay: 0,
        late: 0,
        leave: 0,
        totalRecords: 0,
      },
    }));

    const totalRevenue = salesByDay.reduce((sum, d) => sum + d.revenue, 0);
    const totalTax = salesByDay.reduce((sum, d) => sum + d.tax, 0);
    const totalDiscount = salesByDay.reduce((sum, d) => sum + d.discount, 0);

    return sendSuccess(res, 200, 'Reports generated', {
      totals: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalTax: Number(totalTax.toFixed(2)),
        totalDiscount: Number(totalDiscount.toFixed(2)),
        totalPaidTransactions: paymentsByMethod.reduce((s, m) => s + m.count, 0),
      },
      salesByDay,
      salesByWeek,
      salesByMonth,
      salesByYear,
      ordersByStatus,
      ordersByType,
      foodPopularity,
      paymentsByMethod,
      paymentsList,
      inventoryReport,
      customerReport,
      employeeReport,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats, getReports };

