const express = require('express');
const router = express.Router();
const {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getAttendance,
  markAttendance,
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('Admin', 'Manager'));

router.get('/attendance', getAttendance);
router.post('/attendance', markAttendance);

router.get('/', getEmployees);
router.post('/', createEmployee);
router.put('/:id', updateEmployee);
router.delete('/:id', authorize('Admin'), deleteEmployee);

module.exports = router;

