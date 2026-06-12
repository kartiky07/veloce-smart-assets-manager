const express = require('express');
const router = express.Router();
const { getDashboardMetrics, getAuditLogs } = require('../controllers/analyticsController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth);
router.use(requireAdmin);

router.get('/dashboard', getDashboardMetrics);
router.get('/logs', getAuditLogs);

module.exports = router;
