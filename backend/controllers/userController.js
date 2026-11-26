const User = require('../models/User');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Reservation = require('../models/Reservation');
const { syncCustomerProfile } = require('../services/customerSyncService');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

// @desc    Get all customers with search, status filter, and order/reservation counts
// @route   GET /api/users/customers
// @access  Admin, Manager, Waiter, Cashier
const getCustomers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, isActive } = req.query;

    const filter = { role: 'Customer' };
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [total, customers] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    const customerIds = customers.map((c) => c._id);
    const [orderStats, reservationStats, customerProfiles] = await Promise.all([
      Order.aggregate([
        { $match: { customer: { $in: customerIds } } },
        { $group: { _id: '$customer', totalOrders: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
      ]),
      Reservation.aggregate([
        { $match: { customer: { $in: customerIds } } },
        { $group: { _id: '$customer', totalReservations: { $sum: 1 } } },
      ]),
      Customer.find({ user: { $in: customerIds } }).lean(),
    ]);

    const orderMap = new Map(orderStats.map((o) => [String(o._id), o]));
    const resMap = new Map(reservationStats.map((r) => [String(r._id), r]));
    const profileMap = new Map(customerProfiles.map((p) => [String(p.user), p]));

    const enriched = [];
    for (const c of customers) {
      let profile = profileMap.get(String(c._id));
      if (!profile) {
        profile = await syncCustomerProfile(c);
      }
      enriched.push({
        ...c,
        customerCode: profile?.customerCode || '',
        totalOrders: orderMap.get(String(c._id))?.totalOrders || 0,
        totalSpent: Number((orderMap.get(String(c._id))?.totalSpent || 0).toFixed(2)),
        totalReservations: resMap.get(String(c._id))?.totalReservations || 0,
      });
    }

    return sendSuccess(res, 200, 'Customers fetched', enriched, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a new customer from Staff/Admin portal
// @route   POST /api/users/customers
// @access  Admin, Manager, Waiter, Cashier
const createCustomer = async (req, res, next) => {
  try {
    const { name, email, password, phone, address } = req.body;
    if (!name || !email || !password) {
      return sendError(res, 400, 'Name, email, and password are required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return sendError(res, 409, 'A user with this email already exists');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      address: address ? address.trim() : '',
      role: 'Customer',
    });

    const profile = await syncCustomerProfile(user);

    return sendSuccess(res, 201, 'Customer created successfully', {
      _id: user._id,
      customerCode: profile?.customerCode || '',
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      address: user.address,
      isActive: user.isActive,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single customer details with order & reservation history
// @route   GET /api/users/customers/:id
// @access  Admin, Manager, Cashier, Waiter
const getCustomerDetails = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select('-password').lean();
    if (!customer) return sendError(res, 404, 'Customer not found');

    const [orders, reservations, profile] = await Promise.all([
      Order.find({ customer: customer._id }).populate('table', 'tableNumber').sort({ createdAt: -1 }).limit(30),
      Reservation.find({ customer: customer._id }).populate('table', 'tableNumber').sort({ createdAt: -1 }).limit(30),
      Customer.findOne({ user: customer._id }).lean(),
    ]);

    return sendSuccess(res, 200, 'Customer details fetched', {
      customer: { ...customer, customerCode: profile?.customerCode || '' },
      orders,
      reservations,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update customer details
// @route   PUT /api/users/customers/:id
// @access  Admin, Manager
const updateCustomer = async (req, res, next) => {
  try {
    const { name, phone, address, isActive } = req.body;
    const customer = await User.findById(req.params.id).select('-password');
    if (!customer) return sendError(res, 404, 'User not found');

    if (name !== undefined) customer.name = name.trim();
    if (phone !== undefined) customer.phone = phone.trim();
    if (address !== undefined) customer.address = address.trim();
    if (isActive !== undefined) customer.isActive = Boolean(isActive);

    await customer.save();
    await syncCustomerProfile(customer);
    return sendSuccess(res, 200, 'Customer updated successfully', customer);
  } catch (err) {
    next(err);
  }
};

// @desc    Toggle user active status (activate / deactivate account)
// @route   PATCH /api/users/:id/status
// @access  Admin, Manager
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return sendError(res, 404, 'User not found');

    if (String(user._id) === String(req.user._id)) {
      return sendError(res, 400, 'You cannot deactivate your own account');
    }

    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    await user.save();
    if (user.role === 'Customer') {
      await syncCustomerProfile(user);
    }

    return sendSuccess(
      res,
      200,
      `Account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCustomers,
  createCustomer,
  getCustomerDetails,
  updateCustomer,
  toggleUserStatus,
};
