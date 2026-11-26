const Ingredient = require('../models/Ingredient');
const Recipe = require('../models/Recipe');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

// @desc    Get all ingredients (with search, lowStock filter, pagination)
// @route   GET /api/inventory/ingredients
// @access  Admin, Manager, Chef
const getIngredients = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination({ ...req.query, limit: req.query.limit || 50 });
    const { search, lowStock } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { sku: regex }];
    }
    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$currentStock', '$minStockLevel'] };
    }

    const [total, ingredients] = await Promise.all([
      Ingredient.countDocuments(filter),
      Ingredient.find(filter)
        .populate('supplier', 'name companyName phone')
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit),
    ]);

    return sendSuccess(res, 200, 'Ingredients fetched', ingredients, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create ingredient
// @route   POST /api/inventory/ingredients
// @access  Admin, Manager
const createIngredient = async (req, res, next) => {
  try {
    const { name, sku, unit, currentStock, minStockLevel, costPerUnit, supplier } = req.body;
    const ingredient = await Ingredient.create({
      name,
      sku: sku || `ING-${Date.now().toString().slice(-6)}`,
      unit,
      currentStock: Number(currentStock) || 0,
      minStockLevel: Number(minStockLevel) || 5,
      costPerUnit: Number(costPerUnit) || 0,
      supplier: supplier || null,
      lastRestockedAt: Number(currentStock) > 0 ? new Date() : null,
      stockAdjustments:
        Number(currentStock) > 0
          ? [
              {
                type: 'restock',
                quantity: Number(currentStock),
                previousStock: 0,
                newStock: Number(currentStock),
                reason: 'Initial stock entry',
                adjustedBy: req.user._id,
              },
            ]
          : [],
    });

    return sendSuccess(res, 201, 'Ingredient added successfully', ingredient);
  } catch (err) {
    next(err);
  }
};

// @desc    Update ingredient metadata
// @route   PUT /api/inventory/ingredients/:id
// @access  Admin, Manager
const updateIngredient = async (req, res, next) => {
  try {
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) return sendError(res, 404, 'Ingredient not found');

    const { name, sku, unit, minStockLevel, costPerUnit, supplier } = req.body;
    if (name !== undefined) ingredient.name = name;
    if (sku !== undefined) ingredient.sku = sku;
    if (unit !== undefined) ingredient.unit = unit;
    if (minStockLevel !== undefined) ingredient.minStockLevel = Number(minStockLevel);
    if (costPerUnit !== undefined) ingredient.costPerUnit = Number(costPerUnit);
    if (supplier !== undefined) ingredient.supplier = supplier || null;

    await ingredient.save();
    return sendSuccess(res, 200, 'Ingredient updated successfully', ingredient);
  } catch (err) {
    next(err);
  }
};

// @desc    Adjust ingredient stock (restock, wastage, manual adjustment)
// @route   PATCH /api/inventory/ingredients/:id/adjust
// @access  Admin, Manager, Chef
const adjustStock = async (req, res, next) => {
  try {
    const { type = 'restock', quantity, reason = '' } = req.body;
    const ingredient = await Ingredient.findById(req.params.id);
    if (!ingredient) return sendError(res, 404, 'Ingredient not found');

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty === 0) {
      return sendError(res, 400, 'Adjustment quantity must be a non-zero number');
    }

    const previousStock = ingredient.currentStock;
    const signedDelta = type === 'wastage' || type === 'deduction' ? -Math.abs(qty) : qty;
    const newStock = Math.max(0, Number((previousStock + signedDelta).toFixed(3)));

    ingredient.currentStock = newStock;
    if (signedDelta > 0) ingredient.lastRestockedAt = new Date();

    ingredient.stockAdjustments.push({
      type,
      quantity: signedDelta,
      previousStock,
      newStock,
      reason: reason || `Manual ${type}`,
      adjustedBy: req.user._id,
      adjustedAt: new Date(),
    });

    await ingredient.save();
    return sendSuccess(res, 200, 'Stock adjusted successfully', ingredient);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete ingredient
// @route   DELETE /api/inventory/ingredients/:id
// @access  Admin, Manager
const deleteIngredient = async (req, res, next) => {
  try {
    const ingredient = await Ingredient.findByIdAndDelete(req.params.id);
    if (!ingredient) return sendError(res, 404, 'Ingredient not found');
    return sendSuccess(res, 200, 'Ingredient deleted successfully');
  } catch (err) {
    next(err);
  }
};

// @desc    Get all recipes
// @route   GET /api/inventory/recipes
// @access  Admin, Manager, Chef
const getRecipes = async (req, res, next) => {
  try {
    const recipes = await Recipe.find()
      .populate('food', 'name price isVeg category')
      .populate('ingredients.ingredient', 'name unit currentStock minStockLevel')
      .sort({ updatedAt: -1 });
    return sendSuccess(res, 200, 'Recipes fetched', recipes);
  } catch (err) {
    next(err);
  }
};

// @desc    Create or update recipe for a food item
// @route   POST /api/inventory/recipes
// @access  Admin, Manager, Chef
const upsertRecipe = async (req, res, next) => {
  try {
    const { foodId, ingredients, notes } = req.body;
    if (!foodId || !Array.isArray(ingredients) || ingredients.length === 0) {
      return sendError(res, 400, 'Food item and at least one ingredient are required');
    }

    const recipe = await Recipe.findOneAndUpdate(
      { food: foodId },
      {
        food: foodId,
        ingredients,
        notes: notes || '',
        updatedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    )
      .populate('food', 'name price isVeg')
      .populate('ingredients.ingredient', 'name unit currentStock');

    return sendSuccess(res, 200, 'Recipe saved successfully', recipe);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete recipe
// @route   DELETE /api/inventory/recipes/:id
// @access  Admin, Manager
const deleteRecipe = async (req, res, next) => {
  try {
    const recipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!recipe) return sendError(res, 404, 'Recipe not found');
    return sendSuccess(res, 200, 'Recipe deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getIngredients,
  createIngredient,
  updateIngredient,
  adjustStock,
  deleteIngredient,
  getRecipes,
  upsertRecipe,
  deleteRecipe,
};

