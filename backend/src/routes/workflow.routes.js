const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflow.controller');

router.get('/api/v1/workflow/status', workflowController.getStatus);
router.post('/api/v1/workflow/toggle', workflowController.toggleTracking);
router.get('/api/v1/workflow/events', workflowController.listEvents);
router.post('/api/v1/workflow/events', workflowController.logEvent);
router.get('/api/v1/workflow/summary', workflowController.getSummary);
router.get('/api/v1/workflow/recommendations', workflowController.getRecommendations);

module.exports = router;
