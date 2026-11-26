const Order = require('../models/Order');
const Table = require('../models/Table');
const User = require('../models/User');
const { calculateOrderTotals } = require('../services/orderService');
const { deductInventoryForOrder } = require('../services/inventoryService');
const { generateOrderNumber } = require('../utils/codeGenerator');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

// @desc    Create new order (calculates all prices & GST on backend)
// @route   POST /api/orders
// @access  Private (All authenticated roles)
const createOrder = async (req, res, next) => {
  try {
    const {
      items,
      orderType = 'Dine-In',
      tableId,
      customerId,
      customerName,
      deliveryAddress,
      notes,
      discountPercent = 0,
    } = req.body;

    // Only Admin, Manager, or Cashier can apply discounts
    const allowedDiscount = ['Admin', 'Manager', 'Cashier'].includes(req.user.role)
      ? discountPercent
      : 0;

    const totals = await calculateOrderTotals(items, allowedDiscount);

    let resolvedTable = null;
    if (orderType === 'Dine-In') {
      if (!tableId) {
        return sendError(res, 400, 'Please select a table for Dine-In orders');
      }
      resolvedTable = await Table.findById(tableId);
      if (!resolvedTable || !resolvedTable.isActive) {
        return sendError(res, 404, 'Selected table not found');
      }
      if (resolvedTable.status === 'Occupied') {
        return sendError(res, 409, `Table ${resolvedTable.tableNumber} is currently occupied`);
      }
    }

    if (orderType === 'Delivery' && !(deliveryAddress || req.user.address)) {
      return sendError(res, 400, 'Delivery address is required for delivery orders');
    }

    let resolvedCustomerId = null;
    let resolvedCustomerName = customerName || 'Walk-in Guest';

    if (req.user.role === 'Customer') {
      resolvedCustomerId = req.user._id;
      resolvedCustomerName = req.user.name;
    } else if (customerId) {
      const cust = await User.findById(customerId);
      if (cust) {
        resolvedCustomerId = cust._id;
        resolvedCustomerName = cust.name;
      }
    }

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: resolvedCustomerId,
      customerName: resolvedCustomerName,
      table: resolvedTable ? resolvedTable._id : null,
      orderType,
      items: totals.items,
      subtotal: totals.subtotal,
      taxRate: totals.taxRate,
      taxAmount: totals.taxAmount,
      discountPercent: totals.discountPercent,
      discountAmount: totals.discountAmount,
      totalAmount: totals.totalAmount,
      status: 'Pending',
      paymentStatus: 'Pending',
      deliveryAddress: deliveryAddress || (req.user.role === 'Customer' ? req.user.address : ''),
      notes: notes || '',
      createdBy: req.user._id,
      assignedWaiter: req.user.role === 'Waiter' ? req.user._id : null,
      statusHistory: [
        {
          status: 'Pending',
          updatedBy: req.user._id,
          note: 'Order placed',
        },
      ],
    });

    if (resolvedTable) {
      resolvedTable.status = 'Occupied';
      resolvedTable.currentOrder = order._id;
      resolvedTable.currentCustomer = resolvedCustomerId;
      await resolvedTable.save();
    }

    const populated = await Order.findById(order._id)
      .populate('table', 'tableNumber name location')
      .populate('customer', 'name email phone');

    const io = req.app.get('io');
    if (io) {
      io.emit('order:created', populated);
      if (resolvedTable) io.emit('table:updated', resolvedTable);
    }

    return sendSuccess(res, 201, 'Order placed successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Get orders (Customers only see their own orders)
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, orderType, paymentStatus, search } = req.query;

    const filter = {};
    if (req.user.role === 'Customer') {
      filter.customer = req.user._id;
    }
    if (status) filter.status = status;
    if (orderType) filter.orderType = orderType;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ orderNumber: regex }, { customerName: regex }];
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .populate('table', 'tableNumber name')
        .populate('customer', 'name email phone')
        .populate('assignedWaiter', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return sendSuccess(res, 200, 'Orders fetched', orders, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get active kitchen orders for Chef KDS
// @route   GET /api/orders/kitchen
// @access  Admin, Manager, Chef
const getKitchenOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({
      status: { $in: ['Pending', 'Confirmed', 'Preparing', 'Ready'] },
    })
      .populate('table', 'tableNumber name')
      .populate('customer', 'name')
      .sort({ createdAt: 1 });

    return sendSuccess(res, 200, 'Kitchen queue fetched', orders);
  } catch (err) {
    next(err);
  }
};

// @desc    Get single order by ID
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('table', 'tableNumber name location')
      .populate('customer', 'name email phone address')
      .populate('createdBy', 'name role')
      .populate('assignedWaiter', 'name')
      .populate('assignedChef', 'name');

    if (!order) return sendError(res, 404, 'Order not found');

    if (
      req.user.role === 'Customer' &&
      String(order.customer?._id || order.customer) !== String(req.user._id)
    ) {
      return sendError(res, 403, 'Not authorized to view this order');
    }

    return sendSuccess(res, 200, 'Order fetched', order);
  } catch (err) {
    next(err);
  }
};

// @desc    Update order status (and trigger inventory deduction / table release)
// @route   PATCH /api/orders/:id/status
// @access  Private (Staff; Customer can only cancel Pending order)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    if (req.user.role === 'Customer') {
      if (String(order.customer) !== String(req.user._id)) {
        return sendError(res, 403, 'Not authorized to modify this order');
      }
      if (status !== 'Cancelled' || order.status !== 'Pending') {
        return sendError(res, 400, 'Customers can only cancel orders that are still Pending');
      }
    }

    if (order.status === 'Cancelled' || order.status === 'Completed') {
      if (status !== order.status) {
        return sendError(res, 400, `Order is already ${order.status} and cannot be changed`);
      }
    }

    order.status = status;
    if (req.user.role === 'Chef' && ['Confirmed', 'Preparing', 'Ready'].includes(status)) {
      order.assignedChef = req.user._id;
    }

    order.statusHistory.push({
      status,
      updatedBy: req.user._id,
      updatedAt: new Date(),
      note: note || `Status updated to ${status}`,
    });

    await order.save();

    const io = req.app.get('io');

    // Deduct recipe ingredients on Completed (idempotent)
    let lowStockAlerts = [];
    if (status === 'Completed') {
      const result = await deductInventoryForOrder(order, req.user._id, io);
      lowStockAlerts = result.lowStockAlerts || [];
    }

    // Release Dine-In table when order completes or is cancelled
    if (order.table && (status === 'Completed' || status === 'Cancelled')) {
      const table = await Table.findById(order.table);
      if (table && String(table.currentOrder) === String(order._id)) {
        table.status = 'Available';
        table.currentOrder = null;
        table.currentCustomer = null;
        await table.save();
        if (io) io.emit('table:updated', table);
      }
    }

    const populated = await Order.findById(order._id)
      .populate('table', 'tableNumber name')
      .populate('customer', 'name email phone');

    if (io) {
      io.emit('order:statusUpdated', populated);
    }

    return sendSuccess(res, 200, `Order status updated to ${status}`, {
      order: populated,
      lowStockAlerts,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update order items/discount before completion (POS / Waiter / Manager / Admin)
// @route   PUT /api/orders/:id
// @access  Admin, Manager, Waiter, Cashier
const updateOrderDetails = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    if (['Completed', 'Cancelled'].includes(order.status)) {
      return sendError(res, 400, 'Cannot modify a completed or cancelled order');
    }

    const { items, discountPercent, notes } = req.body;
    if (items) {
      const totals = await calculateOrderTotals(
        items,
        discountPercent !== undefined ? discountPercent : order.discountPercent
      );
      order.items = totals.items;
      order.subtotal = totals.subtotal;
      order.taxRate = totals.taxRate;
      order.taxAmount = totals.taxAmount;
      order.discountPercent = totals.discountPercent;
      order.discountAmount = totals.discountAmount;
      order.totalAmount = totals.totalAmount;
    } else if (discountPercent !== undefined) {
      const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
      const discAmt = Number(((order.subtotal * discPct) / 100).toFixed(2));
      const taxable = Math.max(0, Number((order.subtotal - discAmt).toFixed(2)));
      const taxAmt = Number(((taxable * order.taxRate) / 100).toFixed(2));
      order.discountPercent = discPct;
      order.discountAmount = discAmt;
      order.taxAmount = taxAmt;
      order.totalAmount = Number((taxable + taxAmt).toFixed(2));
    }

    if (notes !== undefined) order.notes = notes;
    await order.save();

    const populated = await Order.findById(order._id)
      .populate('table', 'tableNumber name')
      .populate('customer', 'name email phone');

    const io = req.app.get('io');
    if (io) io.emit('order:statusUpdated', populated);

    return sendSuccess(res, 200, 'Order updated successfully', populated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getKitchenOrders,
  getOrderById,
  updateOrderStatus,
  updateOrderDetails,
};

