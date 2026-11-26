const express = require('express');
const router = express.Router();
const {
  getFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood,
  addFoodReview,
} = require('../controllers/foodController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getFoods);
router.get('/:id', getFoodById);

router.post('/', protect, authorize('Admin', 'Manager', 'Chef'), upload.single('image'), createFood);
router.put('/:id', protect, authorize('Admin', 'Manager', 'Chef'), upload.single('image'), updateFood);
router.delete('/:id', protect, authorize('Admin', 'Manager'), deleteFood);
router.post('/:id/reviews', protect, addFoodReview);

module.exports = router;

