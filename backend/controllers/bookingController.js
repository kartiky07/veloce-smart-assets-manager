const Booking = require('../models/Booking');
const Asset = require('../models/Asset');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Helper to check day-by-day availability for an asset across overlapping bookings
const checkAvailability = async (assetId, startDate, endDate, requestedQty, excludeBookingId = null) => {
  const asset = await Asset.findById(assetId);
  if (!asset) {
    throw new Error('Asset not found');
  }
  if (asset.status !== 'Active') {
    throw new Error('Asset is currently under maintenance and cannot be reserved');
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error('Invalid start or end date');
  }

  if (start > end) {
    throw new Error('Start date cannot be after end date');
  }

  if (requestedQty > asset.totalQuantity) {
    throw new Error(`Requested quantity (${requestedQty}) exceeds the total quantity of the asset (${asset.totalQuantity})`);
  }

  // Normalize hours for interval check
  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);

  // Find all approved or issued bookings that overlap with the requested date range
  const query = {
    asset_id: assetId,
    status: { $in: ['APPROVED', 'ISSUED'] },
    startDate: { $lte: endDay },
    endDate: { $gte: startDay }
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const overlappingBookings = await Booking.find(query);

  // Iterate day by day in the range and verify capacity
  for (let d = new Date(startDay); d <= endDay; d.setDate(d.getDate() + 1)) {
    const currentDay = new Date(d);
    currentDay.setHours(12, 0, 0, 0); // Normalize timezone differences

    let allocatedQty = 0;
    for (const booking of overlappingBookings) {
      const bStart = new Date(booking.startDate);
      const bEnd = new Date(booking.endDate);
      bStart.setHours(0, 0, 0, 0);
      bEnd.setHours(23, 59, 59, 999);

      if (currentDay >= bStart && currentDay <= bEnd) {
        allocatedQty += booking.quantity;
      }
    }

    if (allocatedQty + requestedQty > asset.totalQuantity) {
      const available = asset.totalQuantity - allocatedQty;
      const formattedDate = currentDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      throw new Error(`Insufficient inventory on ${formattedDate}. Requested: ${requestedQty}, Available: ${available}, Total Capacity: ${asset.totalQuantity}`);
    }
  }

  return true;
};

const createBooking = async (req, res) => {
  try {
    const { asset_id, quantity, startDate, endDate } = req.body;

    if (!asset_id || !quantity || !startDate || !endDate) {
      return res.status(400).json({ message: 'All booking fields are required' });
    }

    const qty = parseInt(quantity);
    if (qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    // Run overlap validation
    try {
      await checkAvailability(asset_id, startDate, endDate, qty);
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message });
    }

    const booking = new Booking({
      user_id: req.user._id,
      asset_id,
      quantity: qty,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status: 'PENDING'
    });

    await booking.save();

    const asset = await Asset.findById(asset_id);
    await AuditLog.create({
      action: 'BOOKING_REQUESTED',
      userId: req.user._id,
      details: `User requested booking for ${qty}x "${asset.name}" from ${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}`
    });

    // Notify all admins regarding this new request
    try {
      const admins = await User.find({ role: 'ADMIN' });
      const notificationsToInsert = admins.map(admin => ({
        user_id: admin._id,
        booking_id: booking._id,
        message: `New booking request from ${req.user.name}: ${qty}x "${asset.name}" from ${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}.`,
        type: 'REQUEST'
      }));
      if (notificationsToInsert.length > 0) {
        await Notification.insertMany(notificationsToInsert);
      }
    } catch (notifErr) {
      console.error('Failed to create admin notifications on booking request:', notifErr);
    }

    return res.status(201).json(booking);
  } catch (error) {
    console.error('createBooking error:', error);
    return res.status(500).json({ message: 'Server error creating booking' });
  }
};

const getBookings = async (req, res) => {
  try {
    let query = {};
    // If not Admin, user can only see their own bookings
    if (req.user.role !== 'ADMIN') {
      query.user_id = req.user._id;
    } else {
      const { asset_id, status } = req.query;
      if (asset_id) {
        query.asset_id = asset_id;
      }
      if (status) {
        query.status = status;
      }
    }

    const bookings = await Booking.find(query)
      .populate('user_id', 'name email')
      .populate('asset_id', 'name category totalQuantity availableQuantity')
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    console.error('getBookings error:', error);
    return res.status(500).json({ message: 'Server error retrieving bookings' });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['APPROVED', 'REJECTED', 'ISSUED', 'RETURNED'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of ${allowedStatuses.join(', ')}` });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const asset = await Asset.findById(booking.asset_id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset associated with this booking not found' });
    }

    const oldStatus = booking.status;

    if (oldStatus === status) {
      return res.status(400).json({ message: `Booking status is already ${status}` });
    }

    // Dynamic Concurrency & Inventory Level Adjustments
    if (status === 'APPROVED') {
      // Re-run overlap check
      try {
        await checkAvailability(booking.asset_id, booking.startDate, booking.endDate, booking.quantity, booking._id);
      } catch (valErr) {
        return res.status(400).json({ message: `Cannot approve booking: ${valErr.message}` });
      }

      // Check physical availability in warehouse
      if (asset.availableQuantity < booking.quantity) {
        return res.status(400).json({
          message: `Insufficient inventory in warehouse to approve. Available: ${asset.availableQuantity}, Requested: ${booking.quantity}`
        });
      }

      // Deduct warehouse available quantity upon approval
      asset.availableQuantity -= booking.quantity;
      await asset.save();
    }

    if (status === 'ISSUED') {
      // If previous status was not APPROVED, we need to check overlap and deduct stock now
      if (oldStatus !== 'APPROVED') {
        try {
          await checkAvailability(booking.asset_id, booking.startDate, booking.endDate, booking.quantity, booking._id);
        } catch (valErr) {
          return res.status(400).json({ message: `Cannot issue booking: ${valErr.message}` });
        }

        if (asset.availableQuantity < booking.quantity) {
          return res.status(400).json({
            message: `Insufficient inventory in warehouse to issue. Available: ${asset.availableQuantity}, Requested: ${booking.quantity}`
          });
        }

        asset.availableQuantity -= booking.quantity;
        await asset.save();
      }
      // If it was already APPROVED, the quantity was already deducted, so do nothing.
    }

    if (status === 'RETURNED') {
      if (oldStatus !== 'ISSUED') {
        return res.status(400).json({ message: 'Only issued assets can be marked as returned' });
      }

      // Return quantity back to warehouse
      asset.availableQuantity = Math.min(asset.totalQuantity, asset.availableQuantity + booking.quantity);
      await asset.save();
    }

    if (status === 'REJECTED') {
      // If the booking was previously APPROVED or ISSUED, we must return the deducted stock
      if (oldStatus === 'APPROVED' || oldStatus === 'ISSUED') {
        asset.availableQuantity = Math.min(asset.totalQuantity, asset.availableQuantity + booking.quantity);
        await asset.save();
      }
    }

    booking.status = status;
    await booking.save();

    await AuditLog.create({
      action: `BOOKING_${status}`,
      userId: req.user._id,
      details: `Admin changed booking ID ${booking._id} status from ${oldStatus} to ${status} (Asset: "${asset.name}", Qty: ${booking.quantity})`
    });

    // Create notifications for users when booking is approved or rejected
    if (status === 'APPROVED' || status === 'REJECTED') {
      try {
        await Notification.create({
          user_id: booking.user_id,
          booking_id: booking._id,
          message: `Your booking request for ${booking.quantity}x "${asset.name}" has been ${status.toLowerCase()}.`,
          type: status === 'APPROVED' ? 'APPROVAL' : 'REJECTION'
        });
      } catch (notifErr) {
        console.error('Failed to create notification on status update:', notifErr);
      }
    }

    return res.status(200).json(booking);
  } catch (error) {
    console.error('updateBookingStatus error:', error);
    return res.status(500).json({ message: 'Server error updating booking status' });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Ensure the consumer owns this booking
    if (booking.user_id.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied: You can only cancel your own bookings' });
    }

    if (booking.status !== 'PENDING' && booking.status !== 'APPROVED') {
      return res.status(400).json({ message: `Cannot cancel a booking that is ${booking.status}` });
    }

    const oldStatus = booking.status;
    booking.status = 'REJECTED'; // canceling marks as rejected/cancelled
    await booking.save();

    const asset = await Asset.findById(booking.asset_id);
    if (asset && (oldStatus === 'APPROVED' || oldStatus === 'ISSUED')) {
      asset.availableQuantity = Math.min(asset.totalQuantity, asset.availableQuantity + booking.quantity);
      await asset.save();
    }

    await AuditLog.create({
      action: 'BOOKING_CANCELLED',
      userId: req.user._id,
      details: `User cancelled booking ID ${booking._id} (Asset: "${asset ? asset.name : 'Unknown'}", Qty: ${booking.quantity})`
    });

    return res.status(200).json({ message: 'Booking cancelled successfully', booking });
  } catch (error) {
    console.error('cancelBooking error:', error);
    return res.status(500).json({ message: 'Server error cancelling booking' });
  }
};

module.exports = {
  createBooking,
  getBookings,
  updateBookingStatus,
  cancelBooking
};
