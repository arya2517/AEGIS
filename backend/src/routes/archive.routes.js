const express = require('express');
const router = express.Router();
const archiveController = require('../controllers/archive.controller');

router.post('/api/v1/files/analyze-rar', archiveController.analyzeRar);

module.exports = router;
