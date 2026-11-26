const mongoose = require('mongoose');

const TABLE_STATUSES = ['Available', 'Reserved', 'Occupied', 'Cleaning'];

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
      default: '',
    },
    capacity: {
      type: Number,
      required: [true, 'Table capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [20, 'Capacity cannot exceed 20'],
    },
    location: {
      type: String,
      enum: ['Main Hall', 'Window Side', 'Outdoor Patio', 'VIP Lounge'],
      default: 'Main Hall',
    },
    status: {
      type: String,
      enum: TABLE_STATUSES,
      default: 'Available',
    },
    currentOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    currentCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

tableSchema.index({ status: 1, isActive: 1 });

module.exports = mongoose.model('Table', tableSchema);
module.exports.TABLE_STATUSES = TABLE_STATUSES;

