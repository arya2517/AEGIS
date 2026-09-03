class BaseProvider {
  async chat(message, context) {
    throw new Error('Not implemented');
  }
  isConfigured() {
    return false;
  }
  getName() {
    return 'BaseProvider';
  }
  getInfo() {
    return { name: this.getName(), configured: this.isConfigured() };
  }
}

class MockProvider extends BaseProvider {
  async chat(message, context) {
    const lowerMessage = message.toLowerCase();
    let response = "AEGIS received your message. AI provider not configured — using mock responses. Configure an AI provider in .env to enable real AI.";
    
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      response = "Hello there! I'm AEGIS, your personal AI assistant. Note: I'm currently running in mock mode. Please configure an AI provider in .env.";
    } else if (lowerMessage.includes('help')) {
      response = "I can help with various tasks, but right now I am in mock mode. Please configure an AI provider in .env to enable real AI capabilities. Capabilities include: chat, tools, auditing, and more.";
    }
    
    return { response, provider: this.getName() };
  }
  isConfigured() {
    return true;
  }
  getName() {
    return 'mock';
  }
}

class AIService {
  constructor() {
    this.providers = {
      mock: new MockProvider(),
      // openai: new OpenAIProvider(),
      // gemini: new GeminiProvider(),
      // anthropic: new AnthropicProvider(),
      // ollama: new OllamaProvider()
    };
    
    const providerName = process.env.AI_PROVIDER || 'mock';
    this.currentProvider = this.providers[providerName] || this.providers.mock;
  }

  async generateResponse(message, context = {}) {
    return await this.currentProvider.chat(message, context);
  }

  getProviderInfo() {
    return this.currentProvider.getInfo();
  }

  getAvailableProviders() {
    return Object.keys(this.providers).map(key => this.providers[key].getInfo());
  }
}

module.exports = new AIService();
