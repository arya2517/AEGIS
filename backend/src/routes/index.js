const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const chatRoutes = require('./chat.routes');
const conversationRoutes = require('./conversation.routes');
const skillsRoutes = require('./skills.routes');

router.use('/', healthRoutes);
router.use('/', chatRoutes);
router.use('/', conversationRoutes);
router.use('/', skillsRoutes);

module.exports = router;
