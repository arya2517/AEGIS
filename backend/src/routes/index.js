const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const chatRoutes = require('./chat.routes');
const conversationRoutes = require('./conversation.routes');
const skillsRoutes = require('./skills.routes');
const taskRoutes = require('./task.routes');
const memoryRoutes = require('./memory.routes');
const auditlogRoutes = require('./auditlog.routes');
const visionRoutes = require('./vision.routes');
const devicesRoutes = require('./devices.routes');
const healthDataRoutes = require('./healthData.routes');
const workflowRoutes = require('./workflow.routes');
const permissionsRoutes = require('./permissions.routes');
const settingsRoutes = require('./settings.routes');
const archiveRoutes = require('./archive.routes');

router.use('/', healthRoutes);
router.use('/', authRoutes);
router.use('/', chatRoutes);
router.use('/', conversationRoutes);
router.use('/', skillsRoutes);
router.use('/', taskRoutes);
router.use('/', memoryRoutes);
router.use('/', auditlogRoutes);
router.use('/', visionRoutes);
router.use('/', devicesRoutes);
router.use('/', healthDataRoutes);
router.use('/', workflowRoutes);
router.use('/', permissionsRoutes);
router.use('/', settingsRoutes);
router.use('/', archiveRoutes);

module.exports = router;
