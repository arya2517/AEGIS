const express = require('express');
const router = express.Router();
const healthController = require('../controllers/health.controller');

router.get('/', healthController.getRoot);
router.get('/api/v1/health', healthController.getHealth);
router.get('/api/v1/system/status', healthController.getSystemStatus);

module.exports = router;
