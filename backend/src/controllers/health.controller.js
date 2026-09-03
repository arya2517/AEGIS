const { success } = require('../utils/response');
const { isConnected } = require('../database/connection');
const skillsService = require('../services/skills.service');

const getRoot = (req, res) => {
  success(res, {
    name: 'AEGIS',
    version: '0.1.0',
    status: 'online',
    message: 'AEGIS Personal AI Assistant'
  });
};

const getHealth = (req, res) => {
  success(res, {
    status: 'healthy',
    service: 'AEGIS Backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
};

const getSystemStatus = (req, res) => {
  success(res, {
    backend: 'online',
    ai: 'online',
    database: isConnected() ? 'connected' : 'disconnected',
    voice: 'offline',
    vision: 'offline',
    skills: skillsService.list().length > 0 ? 'online' : 'offline'
  });
};

module.exports = { getRoot, getHealth, getSystemStatus };
