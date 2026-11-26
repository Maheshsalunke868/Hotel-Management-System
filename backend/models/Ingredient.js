const mongoose = require('mongoose');

const UNITS = ['kg', 'g', 'l', 'ml', 'pcs', 'dozen', 'pack'];

const stockAdjustmentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['restock', 'deduction', 'wastage', 'adjustment'],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    referenceOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    adjustedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const ingredientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      unique: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    unit: {
      type: String,
      enum: UNITS,
      required: [true, 'Unit is required'],
      default: 'kg',
    },
    currentStock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    minStockLevel: {
      type: Number,
      required: true,
      default: 5,
      min: [0, 'Minimum stock level cannot be negative'],
    },
    costPerUnit: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Cost per unit cannot be negative'],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    lastRestockedAt: {
      type: Date,
      default: null,
    },
    stockAdjustments: {
      type: [stockAdjustmentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

ingredientSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.minStockLevel;
});

ingredientSchema.set('toJSON', { virtuals: true });
ingredientSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Ingredient', ingredientSchema);
module.exports.UNITS = UNITS;

