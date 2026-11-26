const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const Ingredient = require('../models/Ingredient');
const { generatePurchaseNumber } = require('../utils/codeGenerator');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Admin, Manager
const getSuppliers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { companyName: regex }, { phone: regex }];
    }
    const suppliers = await Supplier.find(filter).sort({ createdAt: -1 }).lean();

    const purchaseAgg = await Purchase.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: '$supplier', totalPurchases: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
    ]);
    const aggMap = new Map(purchaseAgg.map((p) => [String(p._id), p]));

    const enriched = suppliers.map((s) => ({
      ...s,
      totalPurchases: aggMap.get(String(s._id))?.totalPurchases || 0,
      totalSpent: Number((aggMap.get(String(s._id))?.totalSpent || 0).toFixed(2)),
    }));

    return sendSuccess(res, 200, 'Suppliers fetched', enriched);
  } catch (err) {
    next(err);
  }
};

// @desc    Create supplier
// @route   POST /api/suppliers
// @access  Admin, Manager
const createSupplier = async (req, res, next) => {
  try {
    const { name, companyName, email, phone, address, gstNumber, productsSupplied, notes } = req.body;
    const products = Array.isArray(productsSupplied)
      ? productsSupplied
      : String(productsSupplied || '')
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean);

    const supplier = await Supplier.create({
      name,
      companyName,
      email: email || '',
      phone,
      address: address || '',
      gstNumber: gstNumber || '',
      productsSupplied: products,
      notes: notes || '',
    });

    return sendSuccess(res, 201, 'Supplier created successfully', supplier);
  } catch (err) {
    next(err);
  }
};

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Admin, Manager
const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return sendError(res, 404, 'Supplier not found');

    const { name, companyName, email, phone, address, gstNumber, productsSupplied, isActive, notes } =
      req.body;
    if (name !== undefined) supplier.name = name;
    if (companyName !== undefined) supplier.companyName = companyName;
    if (email !== undefined) supplier.email = email;
    if (phone !== undefined) supplier.phone = phone;
    if (address !== undefined) supplier.address = address;
    if (gstNumber !== undefined) supplier.gstNumber = gstNumber;
    if (isActive !== undefined) supplier.isActive = Boolean(isActive);
    if (notes !== undefined) supplier.notes = notes;
    if (productsSupplied !== undefined) {
      supplier.productsSupplied = Array.isArray(productsSupplied)
        ? productsSupplied
        : String(productsSupplied)
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
    }

    await supplier.save();
    return sendSuccess(res, 200, 'Supplier updated successfully', supplier);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Admin, Manager
const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id);
    if (!supplier) return sendError(res, 404, 'Supplier not found');
    return sendSuccess(res, 200, 'Supplier deleted successfully');
  } catch (err) {
    next(err);
  }
};

// @desc    Get all purchases
// @route   GET /api/suppliers/purchases
// @access  Admin, Manager
const getPurchases = async (req, res, next) => {
  try {
    const purchases = await Purchase.find()
      .populate('supplier', 'companyName name phone')
      .populate('createdBy', 'name')
      .sort({ purchaseDate: -1 });
    return sendSuccess(res, 200, 'Purchase history fetched', purchases);
  } catch (err) {
    next(err);
  }
};

// @desc    Record supplier purchase & automatically restock ingredients
// @route   POST /api/suppliers/purchases
// @access  Admin, Manager
const createPurchase = async (req, res, next) => {
  try {
    const { supplierId, items, invoiceRef, status = 'Received', notes } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return sendError(res, 400, 'Supplier and at least one purchase item are required');
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return sendError(res, 404, 'Supplier not found');

    const resolvedItems = [];
    let totalAmount = 0;

    for (const row of items) {
      const ingredient = await Ingredient.findById(row.ingredientId || row.ingredient);
      if (!ingredient) {
        return sendError(res, 404, `Ingredient not found: ${row.ingredientId || row.ingredient}`);
      }

      const quantity = Number(row.quantity);
      const unitCost = Number(row.unitCost);
      const totalCost = Number((quantity * unitCost).toFixed(2));
      totalAmount += totalCost;

      resolvedItems.push({
        ingredient: ingredient._id,
        ingredientName: ingredient.name,
        quantity,
        unit: ingredient.unit,
        unitCost,
        totalCost,
      });

      if (status === 'Received') {
        const prev = ingredient.currentStock;
        const nextStock = Number((prev + quantity).toFixed(3));
        ingredient.currentStock = nextStock;
        ingredient.costPerUnit = unitCost;
        ingredient.lastRestockedAt = new Date();
        ingredient.stockAdjustments.push({
          type: 'restock',
          quantity,
          previousStock: prev,
          newStock: nextStock,
          reason: `Supplier Purchase (${supplier.companyName})`,
          adjustedBy: req.user._id,
          adjustedAt: new Date(),
        });
        await ingredient.save();
      }
    }

    const purchase = await Purchase.create({
      purchaseNumber: generatePurchaseNumber(),
      supplier: supplier._id,
      items: resolvedItems,
      totalAmount: Number(totalAmount.toFixed(2)),
      invoiceRef: invoiceRef || '',
      status,
      notes: notes || '',
      createdBy: req.user._id,
    });

    const populated = await purchase.populate('supplier', 'companyName name');
    return sendSuccess(res, 201, 'Purchase recorded and stock updated', populated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getPurchases,
  createPurchase,
};

