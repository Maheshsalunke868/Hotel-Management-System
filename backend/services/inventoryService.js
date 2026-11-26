const Recipe = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');

/**
 * Deducts inventory ingredients for every food item in a completed order
 * according to configured Recipe mappings. Idempotent via order.inventoryDeducted.
 */
const deductInventoryForOrder = async (order, userId = null, io = null) => {
  if (!order || order.inventoryDeducted) {
    return { deducted: false, lowStockAlerts: [] };
  }

  const lowStockAlerts = [];
  const foodIds = order.items.map((item) => item.food);
  const recipes = await Recipe.find({ food: { $in: foodIds } });
  const recipeMap = new Map(recipes.map((r) => [String(r.food), r]));

  for (const item of order.items) {
    const recipe = recipeMap.get(String(item.food));
    if (!recipe || !recipe.ingredients.length) continue;

    for (const ingEntry of recipe.ingredients) {
      const ingredient = await Ingredient.findById(ingEntry.ingredient);
      if (!ingredient) continue;

      const totalRequired = Number((ingEntry.quantityRequired * item.quantity).toFixed(3));
      const previousStock = ingredient.currentStock;
      const newStock = Math.max(0, Number((previousStock - totalRequired).toFixed(3)));

      ingredient.currentStock = newStock;
      ingredient.stockAdjustments.push({
        type: 'deduction',
        quantity: -totalRequired,
        previousStock,
        newStock,
        reason: `Order ${order.orderNumber} (${item.name} x${item.quantity})`,
        referenceOrder: order._id,
        adjustedBy: userId,
        adjustedAt: new Date(),
      });

      await ingredient.save();

      if (newStock <= ingredient.minStockLevel) {
        lowStockAlerts.push({
          _id: ingredient._id,
          name: ingredient.name,
          currentStock: newStock,
          minStockLevel: ingredient.minStockLevel,
          unit: ingredient.unit,
        });
      }
    }
  }

  order.inventoryDeducted = true;
  await order.save();

  if (io && lowStockAlerts.length > 0) {
    io.emit('inventory:lowStock', lowStockAlerts);
  }

  return { deducted: true, lowStockAlerts };
};

module.exports = { deductInventoryForOrder };

