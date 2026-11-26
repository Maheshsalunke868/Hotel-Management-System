const express = require('express');
const router = express.Router();
const {
  getCustomers,
  createCustomer,
  getCustomerDetails,
  updateCustomer,
  toggleUserStatus,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/customers', authorize('Admin', 'Manager', 'Waiter', 'Cashier'), getCustomers);
router.post('/customers', authorize('Admin', 'Manager', 'Waiter', 'Cashier'), createCustomer);
router.get('/customers/:id', authorize('Admin', 'Manager', 'Waiter', 'Cashier'), getCustomerDetails);
router.put('/customers/:id', authorize('Admin', 'Manager'), updateCustomer);
router.patch('/:id/status', authorize('Admin', 'Manager'), toggleUserStatus);

module.exports = router;
