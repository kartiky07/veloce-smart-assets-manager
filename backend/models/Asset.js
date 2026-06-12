const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Audio', 'Camera', 'Props', 'Costumes', 'Lighting', 'Other'],
    default: 'Other'
  },
  description: {
    type: String,
    trim: true
  },
  imageUrl: {
    type: String,
    trim: true,
    default: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=500&auto=format&fit=crop'
  },
  totalQuantity: {
    type: Number,
    required: true,
    min: 0,
    default: 1
  },
  availableQuantity: {
    type: Number,
    required: true,
    min: 0,
    default: 1
  },
  status: {
    type: String,
    enum: ['Active', 'Maintenance'],
    default: 'Active'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Asset', assetSchema);
