const Category = require('../models/Category');
const Food = require('../models/Food');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }
    const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();

    const counts = await Food.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      foodCount: countMap.get(String(cat._id)) || 0,
    }));

    return sendSuccess(res, 200, 'Categories fetched', enriched);
  } catch (err) {
    next(err);
  }
};

// @desc    Create category
// @route   POST /api/categories
// @access  Admin, Manager
const createCategory = async (req, res, next) => {
  try {
    const { name, description, displayOrder, isActive } = req.body;
    if (!name) return sendError(res, 400, 'Category name is required');

    const category = await Category.create({
      name: name.trim(),
      description: description || '',
      displayOrder: Number(displayOrder) || 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return sendSuccess(res, 201, 'Category created successfully', category);
  } catch (err) {
    next(err);
  }
};

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Admin, Manager
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return sendError(res, 404, 'Category not found');

    const { name, description, displayOrder, isActive } = req.body;
    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    return sendSuccess(res, 200, 'Category updated successfully', category);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Admin, Manager
const deleteCategory = async (req, res, next) => {
  try {
    const linkedFoods = await Food.countDocuments({ category: req.params.id });
    if (linkedFoods > 0) {
      return sendError(
        res,
        400,
        `Cannot delete category with ${linkedFoods} food item(s). Reassign or delete those items first.`
      );
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return sendError(res, 404, 'Category not found');

    return sendSuccess(res, 200, 'Category deleted successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

