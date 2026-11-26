const Food = require('../models/Food');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { sendSuccess, sendError, getPagination } = require('../utils/apiResponse');

// @desc    Get foods with search, category, veg/non-veg, price range & pagination
// @route   GET /api/foods
// @access  Public
const getFoods = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, category, isVeg, isAvailable, minPrice, maxPrice, featured, sort } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { tags: regex }];
    }
    if (category) filter.category = category;
    if (isVeg === 'true' || isVeg === 'false') filter.isVeg = isVeg === 'true';
    if (isAvailable === 'true' || isAvailable === 'false') filter.isAvailable = isAvailable === 'true';
    if (featured === 'true') filter.isFeatured = true;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { averageRating: -1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const [total, foods] = await Promise.all([
      Food.countDocuments(filter),
      Food.find(filter)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(limit),
    ]);

    return sendSuccess(res, 200, 'Food items fetched', foods, {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single food item with reviews
// @route   GET /api/foods/:id
// @access  Public
const getFoodById = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id).populate('category', 'name slug');
    if (!food) return sendError(res, 404, 'Food item not found');

    const reviews = await Review.find({ food: food._id })
      .populate('customer', 'name avatar')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, 'Food details fetched', { food, reviews });
  } catch (err) {
    next(err);
  }
};

// @desc    Create food item (supports multipart image upload or image URL)
// @route   POST /api/foods
// @access  Admin, Manager, Chef
const createFood = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      image,
      isVeg,
      preparationTime,
      isAvailable,
      isFeatured,
      tags,
    } = req.body;

    const imagePath = req.file ? `/uploads/${req.file.filename}` : image || '';
    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string' && tags.trim()
      ? tags.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    const food = await Food.create({
      name,
      description,
      price: Number(price),
      category,
      image: imagePath,
      isVeg: isVeg === true || isVeg === 'true',
      preparationTime: Number(preparationTime) || 15,
      isAvailable: isAvailable === undefined ? true : isAvailable === true || isAvailable === 'true',
      isFeatured: isFeatured === true || isFeatured === 'true',
      tags: parsedTags,
    });

    const populated = await food.populate('category', 'name slug');
    return sendSuccess(res, 201, 'Food item created successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Update food item
// @route   PUT /api/foods/:id
// @access  Admin, Manager, Chef
const updateFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) return sendError(res, 404, 'Food item not found');

    const {
      name,
      description,
      price,
      category,
      image,
      isVeg,
      preparationTime,
      isAvailable,
      isFeatured,
      tags,
    } = req.body;

    if (name !== undefined) food.name = name;
    if (description !== undefined) food.description = description;
    if (price !== undefined) food.price = Number(price);
    if (category !== undefined) food.category = category;
    if (req.file) food.image = `/uploads/${req.file.filename}`;
    else if (image !== undefined) food.image = image;
    if (isVeg !== undefined) food.isVeg = isVeg === true || isVeg === 'true';
    if (preparationTime !== undefined) food.preparationTime = Number(preparationTime);
    if (isAvailable !== undefined) food.isAvailable = isAvailable === true || isAvailable === 'true';
    if (isFeatured !== undefined) food.isFeatured = isFeatured === true || isFeatured === 'true';
    if (tags !== undefined) {
      food.tags = Array.isArray(tags)
        ? tags
        : String(tags).split(',').map((t) => t.trim()).filter(Boolean);
    }

    await food.save();
    const populated = await food.populate('category', 'name slug');
    return sendSuccess(res, 200, 'Food item updated successfully', populated);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete food item
// @route   DELETE /api/foods/:id
// @access  Admin, Manager
const deleteFood = async (req, res, next) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);
    if (!food) return sendError(res, 404, 'Food item not found');
    await Review.deleteMany({ food: req.params.id });
    return sendSuccess(res, 200, 'Food item deleted successfully');
  } catch (err) {
    next(err);
  }
};

// @desc    Add review & rating to food item
// @route   POST /api/foods/:id/reviews
// @access  Private (Customer or Staff)
const addFoodReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const food = await Food.findById(req.params.id);
    if (!food) return sendError(res, 404, 'Food item not found');

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return sendError(res, 400, 'Rating must be between 1 and 5');
    }

    const purchasedOrder = await Order.findOne({
      customer: req.user._id,
      'items.food': food._id,
      status: { $in: ['Served', 'Completed'] },
    });

    const review = await Review.create({
      food: food._id,
      customer: req.user._id,
      order: purchasedOrder ? purchasedOrder._id : null,
      rating: numRating,
      comment: comment || '',
      isVerifiedPurchase: Boolean(purchasedOrder),
    });

    const agg = await Review.aggregate([
      { $match: { food: food._id } },
      { $group: { _id: '$food', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (agg.length > 0) {
      food.averageRating = Number(agg[0].avg.toFixed(1));
      food.totalReviews = agg[0].count;
      await food.save();
    }

    const populated = await review.populate('customer', 'name');
    return sendSuccess(res, 201, 'Review submitted successfully', {
      review: populated,
      averageRating: food.averageRating,
      totalReviews: food.totalReviews,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood,
  addFoodReview,
};

