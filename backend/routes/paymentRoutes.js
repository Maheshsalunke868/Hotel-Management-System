const express = require('express');
const router = express.Router();
const {
  createPayment,
  getPayments,
  getInvoiceByOrder,
  refundPayment,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getPayments);
router.post('/', createPayment);
router.get('/invoice/:orderId', getInvoiceByOrder);
router.patch('/:id/refund', authorize('Admin', 'Manager', 'Cashier'), refundPayment);

module.exports = router;

