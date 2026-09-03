const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chat.controller');
const { validateChatMessage } = require('../middleware/validator');

router.post('/api/v1/chat', validateChatMessage, chatController.sendMessage);

module.exports = router;
