const express = require('express');
const router = express.Router();
const {
  getIngredients,
  createIngredient,
  updateIngredient,
  adjustStock,
  deleteIngredient,
  getRecipes,
  upsertRecipe,
  deleteRecipe,
} = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/ingredients', authorize('Admin', 'Manager', 'Chef'), getIngredients);
router.post('/ingredients', authorize('Admin', 'Manager'), createIngredient);
router.put('/ingredients/:id', authorize('Admin', 'Manager'), updateIngredient);
router.patch('/ingredients/:id/adjust', authorize('Admin', 'Manager', 'Chef'), adjustStock);
router.delete('/ingredients/:id', authorize('Admin', 'Manager'), deleteIngredient);

router.get('/recipes', authorize('Admin', 'Manager', 'Chef'), getRecipes);
router.post('/recipes', authorize('Admin', 'Manager', 'Chef'), upsertRecipe);
router.delete('/recipes/:id', authorize('Admin', 'Manager'), deleteRecipe);

module.exports = router;

