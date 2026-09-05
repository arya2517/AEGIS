const express = require('express');
const router = express.Router();
const memoryController = require('../controllers/memory.controller');

router.get('/api/v1/memories', memoryController.listMemories);
router.get('/api/v1/memories/search', memoryController.searchMemories);
router.post('/api/v1/memories', memoryController.addMemory);
router.delete('/api/v1/memories/clear', memoryController.clearMemories);
router.get('/api/v1/memories/:id', memoryController.getMemory);
router.put('/api/v1/memories/:id', memoryController.updateMemory);
router.delete('/api/v1/memories/:id', memoryController.deleteMemory);

module.exports = router;
