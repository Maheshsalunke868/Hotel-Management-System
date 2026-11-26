const express = require('express');
const router = express.Router();
const {
  getTables,
  createTable,
  updateTable,
  releaseTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getTables);
router.post('/', protect, authorize('Admin', 'Manager'), createTable);
router.put('/:id', protect, authorize('Admin', 'Manager', 'Waiter'), updateTable);
router.patch('/:id/release', protect, authorize('Admin', 'Manager', 'Waiter', 'Cashier'), releaseTable);
router.delete('/:id', protect, authorize('Admin', 'Manager'), deleteTable);

module.exports = router;

