const { success, error } = require('../utils/response');
const conversationService = require('../services/conversation.service');

const listConversations = (req, res) => {
  const convs = conversationService.listConversations();
  return success(res, convs);
};

const getConversation = (req, res) => {
  const { id } = req.params;
  const conv = conversationService.getConversation(id);
  if (!conv) {
    return error(res, 'NOT_FOUND', 'Conversation not found', 404);
  }
  const messages = conversationService.getMessages(id);
  return success(res, { ...conv, messages });
};

const createConversation = (req, res) => {
  const { title } = req.body;
  const conv = conversationService.createConversation(title || 'New Conversation');
  return success(res, conv);
};

const deleteConversation = (req, res) => {
  const { id } = req.params;
  conversationService.deleteConversation(id);
  return success(res, { deleted: true });
};

module.exports = {
  listConversations,
  getConversation,
  createConversation,
  deleteConversation
};
