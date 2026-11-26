const Table = require('../models/Table');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @desc    Get all tables
// @route   GET /api/tables
// @access  Public / Staff
const getTables = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.activeOnly === 'true') filter.isActive = true;

    const tables = await Table.find(filter)
      .populate('currentOrder', 'orderNumber totalAmount status')
      .populate('currentCustomer', 'name phone')
      .sort({ tableNumber: 1 });

    return sendSuccess(res, 200, 'Tables fetched', tables);
  } catch (err) {
    next(err);
  }
};

// @desc    Create table
// @route   POST /api/tables
// @access  Admin, Manager
const createTable = async (req, res, next) => {
  try {
    const { tableNumber, name, capacity, location, status } = req.body;
    const table = await Table.create({
      tableNumber: tableNumber.trim(),
      name: name || `Table ${tableNumber}`,
      capacity: Number(capacity),
      location: location || 'Main Hall',
      status: status || 'Available',
    });

    const io = req.app.get('io');
    if (io) io.emit('table:updated', table);

    return sendSuccess(res, 201, 'Table created successfully', table);
  } catch (err) {
    next(err);
  }
};

// @desc    Update table
// @route   PUT /api/tables/:id
// @access  Admin, Manager, Waiter
const updateTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return sendError(res, 404, 'Table not found');

    const { tableNumber, name, capacity, location, status, isActive, currentCustomer } = req.body;
    if (tableNumber !== undefined) table.tableNumber = tableNumber.trim();
    if (name !== undefined) table.name = name;
    if (capacity !== undefined) table.capacity = Number(capacity);
    if (location !== undefined) table.location = location;
    if (isActive !== undefined) table.isActive = Boolean(isActive);
    if (currentCustomer !== undefined) table.currentCustomer = currentCustomer || null;

    if (status !== undefined) {
      table.status = status;
      if (status === 'Available') {
        table.currentOrder = null;
        table.currentCustomer = null;
      }
    }

    await table.save();
    const io = req.app.get('io');
    if (io) io.emit('table:updated', table);

    return sendSuccess(res, 200, 'Table updated successfully', table);
  } catch (err) {
    next(err);
  }
};

// @desc    Release table back to Available
// @route   PATCH /api/tables/:id/release
// @access  Admin, Manager, Waiter, Cashier
const releaseTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return sendError(res, 404, 'Table not found');

    table.status = 'Available';
    table.currentOrder = null;
    table.currentCustomer = null;
    await table.save();

    const io = req.app.get('io');
    if (io) io.emit('table:updated', table);

    return sendSuccess(res, 200, `Table ${table.tableNumber} is now available`, table);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete table
// @route   DELETE /api/tables/:id
// @access  Admin, Manager
const deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return sendError(res, 404, 'Table not found');
    if (table.status === 'Occupied') {
      return sendError(res, 400, 'Cannot delete an occupied table');
    }

    await table.deleteOne();
    return sendSuccess(res, 200, 'Table deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTables,
  createTable,
  updateTable,
  releaseTable,
  deleteTable,
};

