const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const chatRoutes = require('./chat.routes');
const conversationRoutes = require('./conversation.routes');
const skillsRoutes = require('./skills.routes');
const taskRoutes = require('./task.routes');
const memoryRoutes = require('./memory.routes');
const auditlogRoutes = require('./auditlog.routes');

router.use('/', healthRoutes);
router.use('/', chatRoutes);
router.use('/', conversationRoutes);
router.use('/', skillsRoutes);
router.use('/', taskRoutes);
router.use('/', memoryRoutes);
router.use('/', auditlogRoutes);

module.exports = router;
