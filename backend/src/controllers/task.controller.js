const { success, error } = require('../utils/response');
const taskService = require('../services/task.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const listTasks = (req, res) => {
  const { status, limit } = req.query;
  const tasks = taskService.listTasks(status, limit ? parseInt(limit, 10) : 50, getUserId(req));
  return success(res, tasks);
};

const getTask = (req, res) => {
  const { id } = req.params;
  const task = taskService.getTask(id, getUserId(req));
  if (!task) {
    return error(res, 'NOT_FOUND', 'Task not found', 404);
  }
  return success(res, task);
};

const createTask = (req, res) => {
  const { title, description, priority, type } = req.body;
  const task = taskService.createTask(title, description, priority, type, getUserId(req));
  return success(res, task);
};

const updateTask = (req, res) => {
  const { id } = req.params;
  const { title, description, status, priority } = req.body;
  
  const existingTask = taskService.getTask(id, getUserId(req));
  if (!existingTask) {
    return error(res, 'NOT_FOUND', 'Task not found', 404);
  }
  
  const updated = taskService.updateTask(id, { title, description, status, priority }, getUserId(req));
  return success(res, updated);
};

const deleteTask = (req, res) => {
  const { id } = req.params;
  const task = taskService.getTask(id, getUserId(req));
  if (!task) {
    return error(res, 'NOT_FOUND', 'Task not found', 404);
  }
  
  taskService.deleteTask(id, getUserId(req));
  return success(res, { deleted: true });
};

const completeTask = (req, res) => {
  const { id } = req.params;
  const task = taskService.getTask(id, getUserId(req));
  if (!task) {
    return error(res, 'NOT_FOUND', 'Task not found', 404);
  }
  
  const completed = taskService.completeTask(id, getUserId(req));
  return success(res, completed);
};

module.exports = {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  completeTask
};
