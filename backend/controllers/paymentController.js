const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Table = require('../models/Table');
const { deductInventoryForOrder } = require('../services/inventoryService');
const { generateInvoiceNumber } = require('../utils/codeGenerator');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

// @desc    Process payment & generate invoice (Never marks Paid without valid confirmation)
// @route   POST /api/payments
// @access  Private (Admin, Manager, Cashier, or Customer paying own order)
const createPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      paymentMethod,
      confirmPayment,
      transactionId,
      discountPercent,
      notes,
      markOrderCompleted = true,
    } = req.body;

    if (!orderId || !paymentMethod) {
      return sendError(res, 400, 'Order ID and payment method are required');
    }

    const order = await Order.findById(orderId);
    if (!order) return sendError(res, 404, 'Order not found');

    if (req.user.role === 'Customer' && String(order.customer) !== String(req.user._id)) {
      return sendError(res, 403, 'You can only pay for your own orders');
    }

    if (order.status === 'Cancelled') {
      return sendError(res, 400, 'Cannot process payment for a cancelled order');
    }

    const existingPaid = await Payment.findOne({ order: order._id, paymentStatus: 'Paid' });
    if (existingPaid || order.paymentStatus === 'Paid') {
      return sendError(res, 409, `Order ${order.orderNumber} has already been paid (Invoice ${existingPaid?.invoiceNumber || ''})`);
    }

    // Staff can apply a settlement discount before payment if provided
    if (discountPercent !== undefined && ['Admin', 'Manager', 'Cashier'].includes(req.user.role)) {
      const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
      const discAmt = Number(((order.subtotal * discPct) / 100).toFixed(2));
      const taxable = Math.max(0, Number((order.subtotal - discAmt).toFixed(2)));
      const taxAmt = Number(((taxable * order.taxRate) / 100).toFixed(2));
      order.discountPercent = discPct;
      order.discountAmount = discAmt;
      order.taxAmount = taxAmt;
      order.totalAmount = Number((taxable + taxAmt).toFixed(2));
    }

    // Explicit confirmation required to mark payment Paid
    if (confirmPayment !== true) {
      const failedPayment = await Payment.create({
        invoiceNumber: generateInvoiceNumber(),
        order: order._id,
        customer: order.customer,
        subtotal: order.subtotal,
        taxRate: order.taxRate,
        taxAmount: order.taxAmount,
        discountAmount: order.discountAmount,
        amount: order.totalAmount,
        paymentMethod,
        paymentStatus: confirmPayment === false ? 'Failed' : 'Pending',
        transactionId: transactionId || '',
        processedBy: req.user._id,
        notes: notes || 'Payment not confirmed',
      });

      order.paymentStatus = failedPayment.paymentStatus;
      await order.save();

      return sendError(
        res,
        402,
        confirmPayment === false
          ? 'Payment simulation failed. No charge confirmed.'
          : 'Payment confirmation is required before marking as Paid.',
        { payment: failedPayment }
      );
    }

    const generatedTxn =
      transactionId?.trim() || `${paymentMethod.toUpperCase()}-${Date.now().toString().slice(-8)}`;

    const payment = await Payment.create({
      invoiceNumber: generateInvoiceNumber(),
      order: order._id,
      customer: order.customer,
      subtotal: order.subtotal,
      taxRate: order.taxRate,
      taxAmount: order.taxAmount,
      discountAmount: order.discountAmount,
      amount: order.totalAmount,
      paymentMethod,
      paymentStatus: 'Paid',
      transactionId: generatedTxn,
      paidAt: new Date(),
      processedBy: req.user._id,
      notes: notes || '',
    });

    order.paymentStatus = 'Paid';
    const io = req.app.get('io');

    if (markOrderCompleted && ['Admin', 'Manager', 'Cashier', 'Waiter'].includes(req.user.role)) {
      order.status = 'Completed';
      order.statusHistory.push({
        status: 'Completed',
        updatedBy: req.user._id,
        note: `Bill settled via ${paymentMethod} (${payment.invoiceNumber})`,
      });
    }

    await order.save();

    if (order.status === 'Completed') {
      await deductInventoryForOrder(order, req.user._id, io);
      if (order.table) {
        const table = await Table.findById(order.table);
        if (table && String(table.currentOrder) === String(order._id)) {
          table.status = 'Available';
          table.currentOrder = null;
          table.currentCustomer = null;
          await table.save();
          if (io) io.emit('table:updated', table);
        }
      }
    }

    const populated = await Payment.findById(payment._id)
      .populate({
        path: 'order',
        populate: { path: 'table', select: 'tableNumber name' },
      })
      .populate('customer', 'name email phone')
      .populate('processedBy', 'name role');

    if (io) {
      io.emit('payment:completed', populated);
      io.emit('order:statusUpdated', order);
    }

    return sendSuccess(res, 201, 'Payment recorded and invoice generated', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Get payment history
// @route   GET /api/payments
// @access  Admin, Manager, Cashier (or Customer own)
const getPayments = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { paymentMethod, paymentStatus, search } = req.query;

    const filter = {};
    if (req.user.role === 'Customer') {
      filter.customer = req.user._id;
    }
    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ invoiceNumber: regex }, { transactionId: regex }];
    }

    const [total, payments] = await Promise.all([
      Payment.countDocuments(filter),
      Payment.find(filter)
        .populate({
          path: 'order',
          select: 'orderNumber orderType status items customerName table',
          populate: { path: 'table', select: 'tableNumber' },
        })
        .populate('customer', 'name email phone')
        .populate('processedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    return sendSuccess(res, 200, 'Payments fetched', payments, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get invoice details by order ID
// @route   GET /api/payments/invoice/:orderId
// @access  Private
const getInvoiceByOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate('table', 'tableNumber name')
      .populate('customer', 'name email phone address');
    if (!order) return sendError(res, 404, 'Order not found');

    if (
      req.user.role === 'Customer' &&
      String(order.customer?._id || order.customer) !== String(req.user._id)
    ) {
      return sendError(res, 403, 'Not authorized to access this invoice');
    }

    const payment = await Payment.findOne({ order: order._id })
      .sort({ createdAt: -1 })
      .populate('processedBy', 'name');

    return sendSuccess(res, 200, 'Invoice details fetched', {
      restaurant: {
        name: 'SaffronPlate Fine Dining & Kitchen',
        address: '101 Saffron Tower, MG Road, Bengaluru - 560001',
        phone: '+91 80 4123 9876',
        gstin: '29AABCS1429B1Z8',
      },
      order,
      payment,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Refund a paid payment
// @route   PATCH /api/payments/:id/refund
// @access  Admin, Manager, Cashier
const refundPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return sendError(res, 404, 'Payment record not found');

    if (payment.paymentStatus !== 'Paid') {
      return sendError(res, 400, 'Only Paid transactions can be refunded');
    }

    payment.paymentStatus = 'Refunded';
    payment.notes = req.body.reason || 'Refunded by staff';
    await payment.save();

    await Order.findByIdAndUpdate(payment.order, { paymentStatus: 'Refunded' });
    return sendSuccess(res, 200, 'Payment refunded successfully', payment);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createPayment,
  getPayments,
  getInvoiceByOrder,
  refundPayment,
};

