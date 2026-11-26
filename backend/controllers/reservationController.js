const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { generateReservationCode } = require('../utils/codeGenerator');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

const timeToMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const hasTimeOverlap = (slotA, durA, slotB, durB) => {
  const startA = timeToMinutes(slotA);
  const endA = startA + durA;
  const startB = timeToMinutes(slotB);
  const endB = startB + durB;
  return startA < endB && startB < endA;
};

// @desc    Check available tables for a given date, timeSlot, and guestCount
// @route   GET /api/reservations/availability
// @access  Public
const checkAvailability = async (req, res, next) => {
  try {
    const { date, timeSlot, guestCount = 2, durationMinutes = 90 } = req.query;
    if (!date || !timeSlot) {
      return sendError(res, 400, 'Date (YYYY-MM-DD) and timeSlot (HH:mm) are required');
    }

    const candidateTables = await Table.find({
      isActive: true,
      capacity: { $gte: Number(guestCount) },
    }).sort({ capacity: 1, tableNumber: 1 });

    const existingReservations = await Reservation.find({
      reservationDate: date,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });

    const availableTables = candidateTables.filter((table) => {
      const conflicts = existingReservations.filter(
        (r) =>
          String(r.table) === String(table._id) &&
          hasTimeOverlap(timeSlot, Number(durationMinutes), r.timeSlot, r.durationMinutes || 90)
      );
      return conflicts.length === 0;
    });

    return sendSuccess(res, 200, 'Availability checked', availableTables);
  } catch (err) {
    next(err);
  }
};

// @desc    Get reservations (Customers see own, staff see all)
// @route   GET /api/reservations
// @access  Private
const getReservations = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status, date, search } = req.query;

    const filter = {};
    if (req.user.role === 'Customer') {
      filter.customer = req.user._id;
    }
    if (status) filter.status = status;
    if (date) filter.reservationDate = date;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ reservationCode: regex }, { customerName: regex }, { customerPhone: regex }];
    }

    const [total, reservations] = await Promise.all([
      Reservation.countDocuments(filter),
      Reservation.find(filter)
        .populate('table', 'tableNumber name capacity location status')
        .populate('customer', 'name email phone')
        .sort({ reservationDate: -1, timeSlot: 1 })
        .skip(skip)
        .limit(limit),
    ]);

    return sendSuccess(res, 200, 'Reservations fetched', reservations, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a reservation (with overlap & capacity validation)
// @route   POST /api/reservations
// @access  Private
const createReservation = async (req, res, next) => {
  try {
    const {
      tableId,
      reservationDate,
      timeSlot,
      guestCount,
      customerName,
      customerPhone,
      customerEmail,
      specialRequests,
      durationMinutes = 90,
    } = req.body;

    const table = await Table.findById(tableId);
    if (!table || !table.isActive) {
      return sendError(res, 404, 'Selected table not found or inactive');
    }

    if (Number(guestCount) > table.capacity) {
      return sendError(
        res,
        400,
        `Table ${table.tableNumber} has capacity for ${table.capacity} guests (${guestCount} requested)`
      );
    }

    const existingForTable = await Reservation.find({
      table: table._id,
      reservationDate,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] },
    });

    const conflict = existingForTable.find((r) =>
      hasTimeOverlap(timeSlot, Number(durationMinutes), r.timeSlot, r.durationMinutes || 90)
    );

    if (conflict) {
      return sendError(
        res,
        409,
        `Table ${table.tableNumber} is already reserved around ${conflict.timeSlot} on ${reservationDate}`
      );
    }

    const reservation = await Reservation.create({
      reservationCode: generateReservationCode(),
      customer: req.user.role === 'Customer' ? req.user._id : req.body.customerId || null,
      customerName: customerName || req.user.name,
      customerPhone: customerPhone || req.user.phone || 'N/A',
      customerEmail: customerEmail || req.user.email,
      table: table._id,
      reservationDate,
      timeSlot,
      durationMinutes: Number(durationMinutes),
      guestCount: Number(guestCount),
      status: 'Confirmed',
      specialRequests: specialRequests || '',
      createdBy: req.user._id,
    });

    // If reservation is for today and table is currently Available, mark it Reserved
    const todayStr = new Date().toISOString().split('T')[0];
    if (reservationDate === todayStr && table.status === 'Available') {
      table.status = 'Reserved';
      await table.save();
    }

    const populated = await reservation.populate('table', 'tableNumber name capacity location');
    const io = req.app.get('io');
    if (io) io.emit('reservation:created', populated);

    return sendSuccess(res, 201, 'Table reserved successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update reservation status
// @route   PATCH /api/reservations/:id/status
// @access  Private (Customer can only cancel own reservation)
const updateReservationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return sendError(res, 404, 'Reservation not found');

    if (req.user.role === 'Customer') {
      if (String(reservation.customer) !== String(req.user._id)) {
        return sendError(res, 403, 'Not authorized to modify this reservation');
      }
      if (status !== 'Cancelled') {
        return sendError(res, 403, 'Customers can only cancel their own reservations');
      }
    }

    reservation.status = status;
    await reservation.save();

    const table = await Table.findById(reservation.table);
    if (table) {
      if (status === 'Seated') {
        table.status = 'Occupied';
        table.currentCustomer = reservation.customer;
        await table.save();
      } else if ((status === 'Cancelled' || status === 'Completed') && table.status === 'Reserved') {
        table.status = 'Available';
        table.currentCustomer = null;
        await table.save();
      }
    }

    const populated = await reservation.populate('table', 'tableNumber name capacity location');
    return sendSuccess(res, 200, `Reservation marked as ${status}`, populated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  checkAvailability,
  getReservations,
  createReservation,
  updateReservationStatus,
};

