const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    department: {
      type: String,
      enum: ['Management', 'Kitchen', 'Service', 'Billing', 'Operations'],
      required: true,
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
    },
    salary: {
      type: Number,
      required: [true, 'Salary is required'],
      min: [0, 'Salary cannot be negative'],
    },
    shift: {
      type: String,
      enum: ['Morning (08:00-16:00)', 'Evening (15:00-23:00)', 'Full-Day (10:00-22:00)'],
      default: 'Full-Day (10:00-22:00)',
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Active', 'On Leave', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);

