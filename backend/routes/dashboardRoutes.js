const express = require('express');
const router = express.Router();
const { getDashboardStats, getReports } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/stats', authorize('Admin', 'Manager', 'Chef', 'Waiter', 'Cashier'), getDashboardStats);
router.get('/reports', authorize('Admin', 'Manager', 'Cashier'), getReports);

module.exports = router;

