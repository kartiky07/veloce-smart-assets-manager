const express = require('express');
const router = express.Router();
const { getNotifications, markAsRead, markAllAsRead } = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth');

const { checkDeadlinesAndOverdue } = require('../services/notificationScheduler');

// Public endpoint for Vercel Cron to trigger notification checks
router.get('/cron-scan', async (req, res) => {
  const cronSecret = req.headers['x-cron-secret'] || req.query.secret;
  if (process.env.CRON_SECRET && cronSecret !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    await checkDeadlinesAndOverdue();
    res.json({ message: 'Scan executed successfully.' });
  } catch (err) {
    console.error('Cron scan failed:', err);
    res.status(500).json({ error: err.message });
  }
});

router.use(requireAuth);

router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markAsRead);

module.exports = router;
