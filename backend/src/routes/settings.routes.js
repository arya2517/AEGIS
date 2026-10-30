const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settings.controller');

router.get('/api/v1/settings', settingsController.getSettings);
router.put('/api/v1/settings', settingsController.updateSettings);

module.exports = router;
