require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const requestId = require('./middleware/requestId');
const rateLimiter = require('./middleware/rateLimiter');
const auth = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');
const toolRegistry = require('./tools/tool.registry');
const ChatTool = require('./tools/builtin/chat.tool');
const database = require('./database/connection');
const logger = require('./utils/logger');

database.initialize().catch(err => logger.warn('DB init failed', { error: err.message }));

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173'
}));
app.use(express.json({ limit: '1mb' }));
app.use(requestId);
app.use(rateLimiter);

// Auth middleware — only active when AEGIS_API_KEY is set in .env
app.use('/api/v1', auth);

app.use('/', routes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`
    },
    request_id: req.requestId
  });
});

app.use(errorHandler);

toolRegistry.register(new ChatTool());

module.exports = app;
