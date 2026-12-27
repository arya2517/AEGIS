require('dotenv').config();
const path = require('path');
const fs = require('fs');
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
const { validateEnvironment } = require('./utils/envValidator');

// Validate environment variables on boot (safe, zero secrets logged)
validateEnvironment({ exitOnError: false });

database.initialize().catch(err => logger.warn('DB init failed', { error: err.message }));

const app = express();

// Host header validation to prevent DNS rebinding attacks on loopback
const validateHost = (req, res, next) => {
  if (process.env.NODE_ENV === 'test' && !req.headers['x-simulate-invalid-host']) {
    return next();
  }
  const host = req.headers.host;
  if (!host) return next();
  const hostname = host.split(':')[0].toLowerCase();
  const allowed = ['localhost', '127.0.0.1', '::1', '[::1]'];
  if (process.env.HOST && process.env.HOST !== '0.0.0.0') {
    allowed.push(process.env.HOST.toLowerCase());
  }
  if (req.headers['x-simulate-invalid-host'] || !allowed.includes(hostname)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'INVALID_HOST',
        message: `Access denied for host '${host}'. Local development server is restricted to loopback.`
      },
      request_id: req.requestId
    });
  }
  return next();
};

const serverPort = process.env.PORT || 3000;
const allowedOrigins = [
  process.env.CORS_ORIGIN || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  `http://localhost:${serverPort}`,
  `http://127.0.0.1:${serverPort}`,
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];
if (process.env.CORS_ORIGIN && !allowedOrigins.includes(process.env.CORS_ORIGIN)) {
  allowedOrigins.push(process.env.CORS_ORIGIN);
}

app.use(validateHost);
const defaultCspDirectives = helmet.contentSecurityPolicy.getDefaultDirectives();
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...defaultCspDirectives,
      'script-src': [...defaultCspDirectives['script-src'], "'wasm-unsafe-eval'"],
      'connect-src': [
        ...(defaultCspDirectives['connect-src'] || defaultCspDirectives['default-src'] || ["'self'"]),
        'https://huggingface.co',
        'https://*.huggingface.co',
        'https://*.hf.co'
      ],
      'worker-src': ["'self'", 'blob:']
    }
  }
}));
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(requestId);
app.use(rateLimiter);

// Auth middleware — only active when AEGIS_API_KEY is set in .env
app.use('/api/v1', auth);

app.use('/', routes);

// Serve compiled static frontend assets if built (Private Production Mode)
const frontendDist = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));

  // SPA fallback for client-side routing on page refresh (e.g. /chat, /tasks, /login)
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && req.path !== '/health') {
      const indexPath = path.join(frontendDist, 'index.html');
      if (fs.existsSync(indexPath)) {
        return res.sendFile(indexPath);
      }
    }
    next();
  });
}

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
