const logger = require('../utils/logger');
const OpenAIProvider = require('./providers/openai.provider');
const GeminiProvider = require('./providers/gemini.provider');
const OllamaProvider = require('./providers/ollama.provider');

class BaseProvider {
  async chat(message, context) { throw new Error('Not implemented'); }
  isConfigured() { return false; }
  getName() { return 'BaseProvider'; }
  getInfo() { return { name: this.getName(), configured: this.isConfigured() }; }
}

class MockProvider extends BaseProvider {
  async chat(message, context) {
    const lowerMessage = message.toLowerCase();
    let response = "AEGIS received your message. AI provider not configured — using mock responses. Configure an AI provider in .env to enable real AI.";
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      response = "Hello there! I'm AEGIS, your personal AI assistant. Note: I'm currently running in mock mode. Please configure an AI provider in .env.";
    } else if (lowerMessage.includes('help')) {
      response = "I can help with various tasks, but right now I am in mock mode. Configure an AI provider in .env. Capabilities include: chat, voice, coding assistant, skills (system info, time, calculator), and more.";
    } else if (lowerMessage.includes('time') || lowerMessage.includes('date')) {
      response = `The current time is ${new Date().toLocaleString()}. (Mock mode — configure AI provider for intelligent responses.)`;
    } else if (lowerMessage.includes('who are you') || lowerMessage.includes('what are you')) {
      response = "I'm AEGIS — Artificial Engineering & General Intelligent System. I'm your personal AI assistant designed for privacy-first, local-first intelligence. Currently running in mock mode.";
    }
    
    return { response, provider: this.getName() };
  }
  isConfigured() { return true; }
  getName() { return 'mock'; }
}

class AIService {
  constructor() {
    this.providers = {
      mock: new MockProvider(),
      openai: new OpenAIProvider(),
      gemini: new GeminiProvider(),
      ollama: new OllamaProvider(),
    };
    
    const providerName = process.env.AI_PROVIDER || 'mock';
    this.currentProvider = this.providers[providerName] || this.providers.mock;
    
    logger.info(`AI provider: ${this.currentProvider.getName()}`, {
      configured: this.currentProvider.isConfigured ? this.currentProvider.isConfigured() : 'unknown'
    });
  }

  async generateResponse(message, context = {}) {
    try {
      return await this.currentProvider.chat(message, context);
    } catch (err) {
      logger.error('AI provider error, falling back to mock', { 
        provider: this.currentProvider.getName(),
        error: err.message 
      });
      // Fall back to mock on provider error
      const mockResponse = await this.providers.mock.chat(message, context);
      return {
        ...mockResponse,
        response: `[Provider error: ${err.message}] ` + mockResponse.response,
        fallback: true
      };
    }
  }

  getProviderInfo() {
    return this.currentProvider.getInfo();
  }

  getAvailableProviders() {
    return Object.keys(this.providers).map(key => ({
      ...this.providers[key].getInfo(),
      active: key === this.currentProvider.getName()
    }));
  }

  getCurrentProviderName() {
    return this.currentProvider.getName();
  }
}

module.exports = new AIService();
