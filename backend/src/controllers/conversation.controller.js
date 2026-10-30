const { success, error } = require('../utils/response');
const conversationService = require('../services/conversation.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listConversations = (req, res) => {
  const convs = conversationService.listConversations(getUserId(req));
  return success(res, convs);
};

const getConversation = (req, res) => {
  const { id } = req.params;
  const userId = getUserId(req);
  const conv = conversationService.getConversation(id, userId);
  if (!conv) {
    return error(res, 'NOT_FOUND', 'Conversation not found', 404);
  }
  const messages = conversationService.getMessages(id, userId);
  return success(res, { ...conv, messages });
};

const createConversation = (req, res) => {
  const { title } = req.body;
  const conv = conversationService.createConversation(title || 'New Conversation', getUserId(req));
  return success(res, conv);
};

const deleteConversation = (req, res) => {
  const { id } = req.params;
  const ok = conversationService.deleteConversation(id, getUserId(req));
  if (!ok) {
    return error(res, 'NOT_FOUND', 'Conversation not found', 404);
  }
  return success(res, { deleted: true });
};

module.exports = {
  listConversations,
  getConversation,
  createConversation,
  deleteConversation
};
