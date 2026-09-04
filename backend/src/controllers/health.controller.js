const { success } = require('../utils/response');
const database = require('../database/connection');
const skillsService = require('../services/skills.service');
const aiService = require('../services/ai.service');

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
  const providerInfo = aiService.getProviderInfo();
  success(res, {
    backend: 'online',
    ai: providerInfo.configured ? 'online' : 'mock',
    ai_provider: providerInfo.name + (providerInfo.model ? ` (${providerInfo.model})` : ''),
    ai_providers: aiService.getAvailableProviders(),
    database: database.isConnected() ? 'connected' : 'disconnected',
    voice: 'browser-based',
    vision: 'offline',
    skills: `${skillsService.list().length} available`
  });
};

module.exports = { getRoot, getHealth, getSystemStatus };
