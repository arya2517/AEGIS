const express = require('express');
const router = express.Router();
const healthDataController = require('../controllers/healthData.controller');

router.get('/api/v1/health-data/summary', healthDataController.getSummary);
router.get('/api/v1/health-data/records', healthDataController.listRecords);
router.post('/api/v1/health-data/records', healthDataController.addRecord);
router.post('/api/v1/health-data/sync', healthDataController.syncSource);
router.get('/api/v1/health-data/insights', healthDataController.getInsights);

module.exports = router;
