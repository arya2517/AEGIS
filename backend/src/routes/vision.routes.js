const express = require('express');
const router = express.Router();
const visionController = require('../controllers/vision.controller');

router.post('/api/v1/vision/analyze', visionController.analyzeImage);
router.post('/api/v1/vision/ocr', visionController.extractText);

module.exports = router;
