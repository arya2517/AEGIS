const { success, error } = require('../utils/response');
const aiService = require('../services/ai.service');
const auditService = require('../services/audit.service');
const conversationService = require('../services/conversation.service');
const crypto = require('crypto');

const sendMessage = async (req, res, next) => {
  try {
    const { message, conversation_id } = req.body;
    
    // Get or create conversation
    let convId = conversation_id;
    if (!convId) {
      const conv = conversationService.getOrCreateDefaultConversation();
      convId = conv ? conv.id : 'default';
    }

    // Store user message
    conversationService.addMessage(convId, 'user', message, null, null);
    
    // Get conversation history for context
    const history = conversationService.getMessages(convId, 20) || [];
    const contextHistory = history
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role, content: m.content }));
    
    auditService.logAction({
      action: 'send_message',
      module: 'chat',
      resourceType: 'conversation',
      resourceId: convId,
      result: 'success'
    });

    // Generate AI response with conversation context
    const aiResponse = await aiService.generateResponse(message, {
      history: contextHistory
    });

    // Store assistant response
    const assistantMsg = conversationService.addMessage(
      convId, 'assistant', aiResponse.response, 
      aiResponse.provider, aiResponse.model || 'unknown'
    );

    success(res, {
      conversation_id: convId,
      message_id: assistantMsg ? assistantMsg.id : crypto.randomUUID(),
      response: aiResponse.response,
      provider: aiResponse.provider,
      model: aiResponse.model || null,
      assistant: 'AEGIS',
      fallback: aiResponse.fallback || false
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { sendMessage };
