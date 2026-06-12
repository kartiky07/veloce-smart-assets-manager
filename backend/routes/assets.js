const express = require('express');
const router = express.Router();
const { getAssets, getAssetById, createAsset, updateAsset, deleteAsset } = require('../controllers/assetController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// All asset routes require authentication
router.use(requireAuth);

router.get('/', getAssets);
router.get('/:id', getAssetById);

// Admin-only management routes
router.post('/', requireAdmin, createAsset);
router.put('/:id', requireAdmin, updateAsset);
router.delete('/:id', requireAdmin, deleteAsset);

module.exports = router;
