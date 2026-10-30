const { success, error } = require('../utils/response');
const memoryService = require('../services/memory.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listMemories = (req, res) => {
  const { category, limit } = req.query;
  const memories = memoryService.listMemories(category, limit ? parseInt(limit, 10) : 50, getUserId(req));
  return success(res, memories);
};

const getMemory = (req, res) => {
  const { id } = req.params;
  const memory = memoryService.getMemory(id, getUserId(req));
  if (!memory) {
    return error(res, 'NOT_FOUND', 'Memory not found', 404);
  }
  return success(res, memory);
};

const addMemory = (req, res) => {
  const { content, category, importance, source } = req.body;
  if (!content) {
    return error(res, 'BAD_REQUEST', 'Content is required', 400);
  }
  const memory = memoryService.addMemory(content, category, importance, source, getUserId(req));
  return success(res, memory);
};

const updateMemory = (req, res) => {
  const { id } = req.params;
  const { content, category, importance } = req.body;
  
  const existingMemory = memoryService.getMemory(id, getUserId(req));
  if (!existingMemory) {
    return error(res, 'NOT_FOUND', 'Memory not found', 404);
  }
  
  const updated = memoryService.updateMemory(id, { content, category, importance }, getUserId(req));
  return success(res, updated);
};

const deleteMemory = (req, res) => {
  const { id } = req.params;
  const memory = memoryService.getMemory(id, getUserId(req));
  if (!memory) {
    return error(res, 'NOT_FOUND', 'Memory not found', 404);
  }
  
  memoryService.deleteMemory(id, getUserId(req));
  return success(res, { deleted: true });
};

const clearMemories = (req, res) => {
  const { category } = req.query;
  memoryService.clearMemories(category, getUserId(req));
  return success(res, { cleared: true, category: category || 'all' });
};

const searchMemories = (req, res) => {
  const { q } = req.query;
  if (!q) {
    return error(res, 'BAD_REQUEST', 'Search query (q) is required', 400);
  }
  const results = memoryService.searchMemories(q, getUserId(req));
  return success(res, results);
};

module.exports = {
  listMemories,
  getMemory,
  addMemory,
  updateMemory,
  deleteMemory,
  clearMemories,
  searchMemories
};
