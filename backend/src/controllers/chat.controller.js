const { success, error } = require('../utils/response');
const aiService = require('../services/ai.service');
const auditService = require('../services/audit.service');
const conversationService = require('../services/conversation.service');
const crypto = require('crypto');

const sendMessage = async (req, res, next) => {
  try {
    const { message, conversation_id } = req.body;
    
    let convId = conversation_id;
    if (!convId) {
      const conv = conversationService.getOrCreateDefaultConversation();
      convId = conv ? conv.id : 'default';
    }

    conversationService.addMessage(convId, 'user', message, null, null);
    
    auditService.logAction({
      action: 'send_message',
      module: 'chat',
      resourceType: 'conversation',
      resourceId: convId,
      result: 'success'
    });

    const aiResponse = await aiService.generateResponse(message, {});

    const assistantMsg = conversationService.addMessage(convId, 'assistant', aiResponse.response, aiResponse.provider, 'model-unknown');

    success(res, {
      conversation_id: convId,
      message_id: assistantMsg ? assistantMsg.id : crypto.randomUUID(),
      response: aiResponse.response,
      provider: aiResponse.provider,
      assistant: 'AEGIS'
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { sendMessage };
