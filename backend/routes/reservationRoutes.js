const express = require('express');
const router = express.Router();
const {
  checkAvailability,
  getReservations,
  createReservation,
  updateReservationStatus,
} = require('../controllers/reservationController');
const { protect } = require('../middleware/authMiddleware');

router.get('/availability', checkAvailability);
router.get('/', protect, getReservations);
router.post('/', protect, createReservation);
router.patch('/:id/status', protect, updateReservationStatus);

module.exports = router;

