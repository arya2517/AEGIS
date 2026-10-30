const { success, error } = require('../utils/response');
const aiService = require('../services/ai.service');
const auditService = require('../services/audit.service');
const conversationService = require('../services/conversation.service');
const memoryService = require('../services/memory.service');
const crypto = require('crypto');

const sendMessage = async (req, res, next) => {
  try {
    const { message, conversation_id } = req.body;
    const userId = (req.user && req.user.id) || 'default-user';
    
    // Get or create conversation
    let convId = conversation_id;
    if (!convId || convId === 'new') {
      const title = message.trim().slice(0, 45) + (message.trim().length > 45 ? '...' : '');
      const conv = conversationService.createConversation(title, userId);
      convId = conv ? conv.id : (conversationService.getOrCreateDefaultConversation(userId)?.id || 'default');
    } else {
      const existingConv = conversationService.getConversation(convId, userId);
      if (!existingConv) {
        return error(res, 'NOT_FOUND', 'Conversation not found', 404);
      }
    }

    // Store user message
    conversationService.addMessage(convId, 'user', message, null, null, userId);
    
    // Get conversation history for context
    const history = conversationService.getMessages(convId, userId, 20) || [];
    const contextHistory = history
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role, content: m.content }));
    
    // Retrieve relevant persistent memories for context injection (Phase 2)
    const relevantMemories = memoryService.getRelevantMemories(message, userId);

    auditService.logAction({
      action: 'send_message',
      module: 'chat',
      resourceType: 'conversation',
      resourceId: convId,
      result: 'success',
      userId
    });

    // Generate AI response with conversation context, relevant memories & tool calling
    const aiResponse = await aiService.generateResponse(message, {
      history: contextHistory,
      memories: relevantMemories,
      userId
    });

    // Store assistant response
    const assistantMsg = conversationService.addMessage(
      convId, 'assistant', aiResponse.response, 
      aiResponse.provider, aiResponse.model || 'unknown',
      userId
    );

    success(res, {
      conversation_id: convId,
      message_id: assistantMsg ? assistantMsg.id : crypto.randomUUID(),
      response: aiResponse.response,
      provider: aiResponse.provider,
      model: aiResponse.model || null,
      toolUsed: aiResponse.toolUsed || null,
      assistant: 'AEGIS',
      fallback: aiResponse.fallback || false
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { sendMessage };
