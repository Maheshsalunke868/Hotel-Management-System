const mongoose = require('mongoose');

const RESERVATION_STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'];

const reservationSchema = new mongoose.Schema(
  {
    reservationCode: {
      type: String,
      required: true,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: [true, 'Table selection is required'],
    },
    reservationDate: {
      type: String, // YYYY-MM-DD for exact date slot conflict detection
      required: [true, 'Reservation date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    timeSlot: {
      type: String, // HH:mm (24-hour format e.g. "19:00")
      required: [true, 'Time slot is required'],
      match: [/^\d{2}:\d{2}$/, 'Time slot must be in HH:mm format'],
    },
    durationMinutes: {
      type: Number,
      default: 90,
      min: 30,
      max: 240,
    },
    guestCount: {
      type: Number,
      required: [true, 'Guest count is required'],
      min: [1, 'At least 1 guest required'],
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: 'Confirmed',
    },
    specialRequests: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ table: 1, reservationDate: 1, status: 1 });
reservationSchema.index({ customer: 1, reservationDate: -1 });

module.exports = mongoose.model('Reservation', reservationSchema);
module.exports.RESERVATION_STATUSES = RESERVATION_STATUSES;

