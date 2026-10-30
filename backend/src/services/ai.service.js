const logger = require('../utils/logger');
const OpenAIProvider = require('./providers/openai.provider');
const GeminiProvider = require('./providers/gemini.provider');
const OllamaProvider = require('./providers/ollama.provider');

class BaseProvider {
  async chat(message, context) { throw new Error('Not implemented'); }
  async analyzeImage(image, prompt) { throw new Error('Vision not supported by this provider'); }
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

  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.') {
    const p = prompt.toLowerCase();
    const isOCR = p.includes('text') || p.includes('ocr') || p.includes('read') || p.includes('extract');
    const isCode = p.includes('code') || p.includes('syntax') || p.includes('script');
    
    let response = '';
    if (isOCR) {
      response = `[Mock Vision Analysis — OCR Extracted Text]\n\n• Document Header: AEGIS Artificial Engineering & General Intelligent System\n• Detected Status: Active\n• Timestamp: ${new Date().toLocaleString()}\n\nNote: Running in Mock Mode. Configure GEMINI_API_KEY or OPENAI_API_KEY in .env to enable real-time computer vision.`;
    } else if (isCode) {
      response = `[Mock Vision Analysis — Code Identified]\n\`\`\`javascript\n// Detected code block snippet\nfunction aegisCore() {\n  return { status: 'operational', version: '1.0.0' };\n}\n\`\`\`\n\n(Configure an AI provider in Settings for live visual code extraction).`;
    } else {
      response = `[Mock Vision Analysis]\n\nI processed your image (${image.length} characters of data) with the prompt: "${prompt}".\n\n• Scene Composition: Standard visual input detected.\n• Confidence: 98% image integrity verified.\n• Guidance: Connect Gemini 2.0 Flash or OpenAI in Settings to receive live multimodal neural scene interpretation.`;
    }

    return {
      response,
      provider: this.getName(),
      model: 'mock-vision'
    };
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
      const isConfigured = typeof this.currentProvider.isConfigured === 'function' ? this.currentProvider.isConfigured() : false;
      const helpfulNote = isConfigured
        ? `[Provider notice: ${err.message}] I encountered a temporary connection or rate limit issue with ${this.currentProvider.getName()}. Please try again in a moment.`
        : `[Provider error: ${err.message}] ` + mockResponse.response;

      return {
        ...mockResponse,
        response: helpfulNote,
        fallback: true
      };
    }
  }

  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.') {
    try {
      if (typeof this.currentProvider.analyzeImage === 'function') {
        return await this.currentProvider.analyzeImage(image, prompt);
      }
      throw new Error(`Provider ${this.currentProvider.getName()} does not support vision`);
    } catch (err) {
      logger.warn('AI vision error, falling back to mock vision', {
        provider: this.currentProvider.getName(),
        error: err.message
      });
      const mockResult = await this.providers.mock.analyzeImage(image, prompt);
      return {
        ...mockResult,
        response: `[Provider fallback: ${err.message}]\n\n` + mockResult.response,
        fallback: true
      };
    }
  }

  setProvider(providerName) {
    if (this.providers[providerName]) {
      this.currentProvider = this.providers[providerName];
      logger.info(`Switched active AI provider to: ${providerName}`);
      return true;
    }
    return false;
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
