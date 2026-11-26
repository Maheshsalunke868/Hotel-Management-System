const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrders,
  getKitchenOrders,
  getOrderById,
  updateOrderStatus,
  updateOrderDetails,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/kitchen', authorize('Admin', 'Manager', 'Chef'), getKitchenOrders);
router.get('/', getOrders);
router.post('/', createOrder);
router.get('/:id', getOrderById);
router.put('/:id', authorize('Admin', 'Manager', 'Waiter', 'Cashier'), updateOrderDetails);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;

