const Food = require('../models/Food');

/**
 * Authoritative server-side calculation of order items, subtotal, GST, discount, and total.
 * Never trusts prices or totals sent from the client.
 */
const calculateOrderTotals = async (itemsInput, discountPercentInput = 0) => {
  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    const err = new Error('Order must contain at least one food item');
    err.statusCode = 400;
    throw err;
  }

  const foodIds = itemsInput.map((item) => item.foodId || item.food);
  const foods = await Food.find({ _id: { $in: foodIds } });
  const foodMap = new Map(foods.map((f) => [String(f._id), f]));

  const resolvedItems = [];
  let subtotal = 0;

  for (const rawItem of itemsInput) {
    const id = String(rawItem.foodId || rawItem.food || '');
    const food = foodMap.get(id);

    if (!food) {
      const err = new Error(`Food item not found: ${id}`);
      err.statusCode = 404;
      throw err;
    }

    if (!food.isAvailable) {
      const err = new Error(`Food item "${food.name}" is currently unavailable`);
      err.statusCode = 400;
      throw err;
    }

    const quantity = parseInt(rawItem.quantity, 10);
    if (!Number.isFinite(quantity) || quantity < 1) {
      const err = new Error(`Invalid quantity for "${food.name}"`);
      err.statusCode = 400;
      throw err;
    }

    const lineSubtotal = Number((food.price * quantity).toFixed(2));
    subtotal += lineSubtotal;

    resolvedItems.push({
      food: food._id,
      name: food.name,
      price: food.price,
      isVeg: food.isVeg,
      preparationTime: food.preparationTime,
      quantity,
      specialInstructions: (rawItem.specialInstructions || '').trim(),
      subtotal: lineSubtotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  const discountPercent = Math.min(100, Math.max(0, Number(discountPercentInput) || 0));
  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2));
  const taxableAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
  const taxRate = Number(process.env.GST_RATE || 5);
  const taxAmount = Number(((taxableAmount * taxRate) / 100).toFixed(2));
  const totalAmount = Number((taxableAmount + taxAmount).toFixed(2));

  return {
    items: resolvedItems,
    subtotal,
    discountPercent,
    discountAmount,
    taxRate,
    taxAmount,
    totalAmount,
  };
};

module.exports = { calculateOrderTotals };

