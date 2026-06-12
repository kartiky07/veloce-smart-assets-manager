const express = require('express');
const router = express.Router();
const { createBooking, getBookings, updateBookingStatus, cancelBooking } = require('../controllers/bookingController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth);

router.get('/', getBookings);
router.post('/', createBooking);
router.put('/:id/cancel', cancelBooking);

// Admin-only approval and lifecycle transitions
router.put('/:id/status', requireAdmin, updateBookingStatus);

module.exports = router;
