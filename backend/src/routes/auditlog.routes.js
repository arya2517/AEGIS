const express = require('express');
const router = express.Router();
const auditLogController = require('../controllers/auditlog.controller');

router.get('/api/v1/audit', auditLogController.listLogs);
router.get('/api/v1/audit/stats', auditLogController.getStats);
router.get('/api/v1/audit/:id', auditLogController.getLog);

module.exports = router;
