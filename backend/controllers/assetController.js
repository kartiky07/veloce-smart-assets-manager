const Asset = require('../models/Asset');
const Booking = require('../models/Booking');
const AuditLog = require('../models/AuditLog');

const getAssets = async (req, res) => {
  try {
    const { category, search, status } = req.query;
    let query = {};

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const assets = await Asset.find(query).sort({ name: 1 });
    return res.status(200).json(assets);
  } catch (error) {
    console.error('getAssets error:', error);
    return res.status(500).json({ message: 'Server error retrieving assets' });
  }
};

const getAssetById = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }
    return res.status(200).json(asset);
  } catch (error) {
    console.error('getAssetById error:', error);
    return res.status(500).json({ message: 'Server error retrieving asset details' });
  }
};

const createAsset = async (req, res) => {
  try {
    const { name, category, description, imageUrl, totalQuantity, status } = req.body;

    if (!name || !category) {
      return res.status(400).json({ message: 'Asset name and category are required' });
    }

    const qty = totalQuantity !== undefined ? parseInt(totalQuantity) : 1;

    const asset = new Asset({
      name,
      category,
      description,
      imageUrl: imageUrl ? imageUrl.trim() : undefined,
      totalQuantity: qty,
      availableQuantity: qty, // initially physical availability matches total
      status: status || 'Active'
    });

    await asset.save();

    await AuditLog.create({
      action: 'ASSET_CREATED',
      userId: req.user._id,
      details: `Admin created asset "${name}" (ID: ${asset._id}) with total quantity ${qty}`
    });

    return res.status(201).json(asset);
  } catch (error) {
    console.error('createAsset error:', error);
    return res.status(500).json({ message: 'Server error creating asset' });
  }
};

const updateAsset = async (req, res) => {
  try {
    const { name, category, description, imageUrl, totalQuantity, availableQuantity, status } = req.body;
    const asset = await Asset.findById(req.params.id);

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    const oldName = asset.name;
    const oldTotal = asset.totalQuantity;
    const oldAvailable = asset.availableQuantity;

    if (name) asset.name = name;
    if (category) asset.category = category;
    if (description !== undefined) asset.description = description;
    if (imageUrl !== undefined) asset.imageUrl = imageUrl;
    if (status) asset.status = status;

    if (totalQuantity !== undefined) {
      const newTotal = parseInt(totalQuantity);
      if (newTotal < 0) {
        return res.status(400).json({ message: 'Total quantity cannot be negative' });
      }
      
      // If total quantity changes, adjust available quantity proportionally or set it
      // Let's adjust availableQuantity by the delta if availableQuantity is not explicitly updated
      if (availableQuantity === undefined) {
        const delta = newTotal - oldTotal;
        asset.availableQuantity = Math.max(0, oldAvailable + delta);
      }
      asset.totalQuantity = newTotal;
    }

    if (availableQuantity !== undefined) {
      const newAvailable = parseInt(availableQuantity);
      if (newAvailable < 0) {
        return res.status(400).json({ message: 'Available quantity cannot be negative' });
      }
      if (newAvailable > asset.totalQuantity) {
        return res.status(400).json({ message: 'Available quantity cannot exceed total quantity' });
      }
      asset.availableQuantity = newAvailable;
    }

    await asset.save();

    await AuditLog.create({
      action: 'ASSET_UPDATED',
      userId: req.user._id,
      details: `Admin updated asset "${asset.name}" (ID: ${asset._id}). Total: ${oldTotal}->${asset.totalQuantity}, Available: ${oldAvailable}->${asset.availableQuantity}`
    });

    return res.status(200).json(asset);
  } catch (error) {
    console.error('updateAsset error:', error);
    return res.status(500).json({ message: 'Server error updating asset' });
  }
};

const deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' });
    }

    // Check if there are active bookings ('APPROVED', 'ISSUED') for this asset
    const activeBookings = await Booking.findOne({
      asset_id: asset._id,
      status: { $in: ['APPROVED', 'ISSUED'] }
    });

    if (activeBookings) {
      return res.status(400).json({
        message: 'Cannot delete asset. There are active bookings (APPROVED or ISSUED) associated with it.'
      });
    }

    await Asset.findByIdAndDelete(req.params.id);

    await AuditLog.create({
      action: 'ASSET_DELETED',
      userId: req.user._id,
      details: `Admin deleted asset "${asset.name}" (ID: ${asset._id})`
    });

    return res.status(200).json({ message: 'Asset deleted successfully' });
  } catch (error) {
    console.error('deleteAsset error:', error);
    return res.status(500).json({ message: 'Server error deleting asset' });
  }
};

module.exports = {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset
};
