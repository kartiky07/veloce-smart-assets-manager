const Booking = require('../models/Booking');
const Asset = require('../models/Asset');
const AuditLog = require('../models/AuditLog');

const getDashboardMetrics = async (req, res) => {
  try {
    const today = new Date();

    // 1. Metric: Active Bookings (APPROVED or ISSUED)
    const activeBookingsCount = await Booking.countDocuments({
      status: { $in: ['APPROVED', 'ISSUED'] }
    });

    // 2. Metric: Available Physical Inventory & asset metadata setup
    const assets = await Asset.find();
    let totalAvailableQuantity = 0;
    let totalCapacity = 0;
    
    const assetStats = {};
    assets.forEach(asset => {
      assetStats[asset._id] = {
        name: asset.name,
        category: asset.category,
        bookingsCount: 0,
        activeBooked: 0,
        totalCapacity: asset.totalQuantity,
        available: asset.availableQuantity
      };
      totalAvailableQuantity += asset.availableQuantity;
      totalCapacity += asset.totalQuantity;
    });

    // 3. Metric: Overdue Returns (ISSUED and endDate < today)
    const overdueReturnsCount = await Booking.countDocuments({
      status: 'ISSUED',
      endDate: { $lt: today }
    });

    // 4. Retrieve bookings to aggregate statistics
    const allBookings = await Booking.find().populate('asset_id');

    allBookings.forEach(booking => {
      if (booking.asset_id && assetStats[booking.asset_id._id]) {
        assetStats[booking.asset_id._id].bookingsCount += 1;
        
        if (['APPROVED', 'ISSUED'].includes(booking.status)) {
          assetStats[booking.asset_id._id].activeBooked += booking.quantity;
        }
      }
    });

    // Chart 1: Most frequently utilized assets (top 5 by total booking count)
    const mostUtilizedAssets = Object.values(assetStats)
      .map(stat => ({
        name: stat.name,
        bookingsCount: stat.bookingsCount
      }))
      .sort((a, b) => b.bookingsCount - a.bookingsCount)
      .slice(0, 5);

    // Chart 2: Asset utilization rates (currently booked qty vs total capacity)
    const assetUtilizationRates = Object.values(assetStats)
      .map(stat => {
        const rate = stat.totalCapacity > 0 ? Math.round((stat.activeBooked / stat.totalCapacity) * 100) : 0;
        return {
          name: stat.name,
          utilizationRate: rate
        };
      })
      .sort((a, b) => b.utilizationRate - a.utilizationRate)
      .slice(0, 5);

    // Chart 3: Booking Trends over last 7 days (Line Graph data)
    const bookingTrends = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const dailyBookingsCount = allBookings.filter(b => {
        const createdAt = new Date(b.createdAt);
        return createdAt >= date && createdAt <= endOfDay;
      }).length;

      bookingTrends.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        bookings: dailyBookingsCount
      });
    }

    return res.status(200).json({
      metrics: {
        activeBookings: activeBookingsCount,
        availableInventory: totalAvailableQuantity,
        totalCapacity: totalCapacity,
        overdueReturns: overdueReturnsCount
      },
      charts: {
        mostUtilizedAssets,
        assetUtilizationRates,
        bookingTrends
      }
    });
  } catch (error) {
    console.error('getDashboardMetrics error:', error);
    return res.status(500).json({ message: 'Server error retrieving dashboard metrics' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate('userId', 'name email role')
      .sort({ timestamp: -1 })
      .limit(100);

    return res.status(200).json(logs);
  } catch (error) {
    console.error('getAuditLogs error:', error);
    return res.status(500).json({ message: 'Server error retrieving audit logs' });
  }
};

module.exports = {
  getDashboardMetrics,
  getAuditLogs
};
