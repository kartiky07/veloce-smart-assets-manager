const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

const checkDeadlinesAndOverdue = async () => {
  console.log(`[${new Date().toISOString()}] Running upcoming return deadline and overdue scan...`);
  try {
    const now = new Date();
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Fetch all currently checked out (ISSUED) assets
    const activeCheckouts = await Booking.find({ status: 'ISSUED' })
      .populate('asset_id')
      .populate('user_id', 'name email');

    let overdueCount = 0;
    let deadlineCount = 0;

    for (const booking of activeCheckouts) {
      if (!booking.asset_id) continue; // Skip if asset deleted
      
      const assetName = booking.asset_id.name;
      const dueDate = new Date(booking.endDate);

      if (dueDate < now) {
        // OVERDUE Case
        // Check if we already created an OVERDUE notification for this booking
        const existingNotif = await Notification.findOne({
          booking_id: booking._id,
          type: 'OVERDUE'
        });

        if (!existingNotif) {
          await Notification.create({
            user_id: booking.user_id._id,
            booking_id: booking._id,
            message: `Warning: Your checkout of ${booking.quantity}x "${assetName}" was due on ${dueDate.toLocaleDateString()} and is now OVERDUE. Please return it to the warehouse immediately.`,
            type: 'OVERDUE'
          });
          
          await AuditLog.create({
            action: 'NOTIFICATION_OVERDUE_SENT',
            details: `Overdue alert generated for user ${booking.user_id.name} regarding asset "${assetName}"`
          });
          overdueCount++;
        }
      } else if (dueDate <= next24Hours) {
        // UPCOMING DEADLINE Case (within 24 hours)
        // Check if we already created a DEADLINE notification for this booking
        const existingNotif = await Notification.findOne({
          booking_id: booking._id,
          type: 'DEADLINE'
        });

        if (!existingNotif) {
          await Notification.create({
            user_id: booking.user_id._id,
            booking_id: booking._id,
            message: `Reminder: Your checkout of ${booking.quantity}x "${assetName}" is due on ${dueDate.toLocaleString()} (within 24 hours). Please return it on time.`,
            type: 'DEADLINE'
          });
          
          await AuditLog.create({
            action: 'NOTIFICATION_DEADLINE_SENT',
            details: `Upcoming deadline alert generated for user ${booking.user_id.name} regarding asset "${assetName}"`
          });
          deadlineCount++;
        }
      }
    }

    if (overdueCount > 0 || deadlineCount > 0) {
      console.log(`[Scheduler] Scan completed. Created ${overdueCount} overdue and ${deadlineCount} deadline notifications.`);
    }
  } catch (error) {
    console.error('Error in notification checkDeadlinesAndOverdue:', error);
  }
};

const startScheduler = () => {
  // Run once immediately on startup
  setTimeout(checkDeadlinesAndOverdue, 5000); // 5-second delay to ensure database connection is established

  // Run every 1 hour (3600000 ms)
  setInterval(checkDeadlinesAndOverdue, 60 * 60 * 1000);
  console.log('Notification background scheduler initialized.');
};

module.exports = {
  startScheduler,
  checkDeadlinesAndOverdue // export for manual trigger in testing
};
