const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');

router.get('/api/v1/tasks', taskController.listTasks);
router.post('/api/v1/tasks', taskController.createTask);
router.get('/api/v1/tasks/:id', taskController.getTask);
router.put('/api/v1/tasks/:id', taskController.updateTask);
router.delete('/api/v1/tasks/:id', taskController.deleteTask);
router.post('/api/v1/tasks/:id/complete', taskController.completeTask);

module.exports = router;
