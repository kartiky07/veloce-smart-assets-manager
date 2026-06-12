const Notification = require('../models/Notification');

const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user_id: req.user._id })
      .populate({
        path: 'booking_id',
        populate: {
          path: 'asset_id',
          select: 'name category'
        }
      })
      .sort({ createdAt: -1 })
      .limit(50); // limit to recent 50 notifications

    return res.status(200).json(notifications);
  } catch (error) {
    console.error('getNotifications error:', error);
    return res.status(500).json({ message: 'Server error retrieving notifications' });
  }
};

const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user_id: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    notification.read = true;
    await notification.save();

    return res.status(200).json(notification);
  } catch (error) {
    console.error('markAsRead error:', error);
    return res.status(500).json({ message: 'Server error updating notification status' });
  }
};

const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { user_id: req.user._id, read: false },
      { $set: { read: true } }
    );

    return res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('markAllAsRead error:', error);
    return res.status(500).json({ message: 'Server error updating all notifications' });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
