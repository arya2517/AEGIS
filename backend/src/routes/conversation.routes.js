const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversation.controller');

router.get('/api/v1/conversations', conversationController.listConversations);
router.post('/api/v1/conversations', conversationController.createConversation);
router.get('/api/v1/conversations/:id', conversationController.getConversation);
router.delete('/api/v1/conversations/:id', conversationController.deleteConversation);

module.exports = router;
