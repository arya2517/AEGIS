const aiService = require('../src/services/ai.service');
const OpenAIProvider = require('../src/services/providers/openai.provider');
const GeminiProvider = require('../src/services/providers/gemini.provider');
const OllamaProvider = require('../src/services/providers/ollama.provider');

describe('AI Providers & AI Service Unit Tests', () => {
  beforeEach(() => {
    aiService.setProvider('mock');
  });

  describe('AIService Core', () => {
    it('should list all available providers with active flags', () => {
      const providers = aiService.getAvailableProviders();
      expect(Array.isArray(providers)).toBe(true);
      expect(providers.length).toBeGreaterThanOrEqual(4);
      const mockEntry = providers.find(p => p.name === 'mock');
      expect(mockEntry).toBeDefined();
      expect(mockEntry.active).toBe(true);
    });

    it('should switch active provider dynamically', () => {
      expect(aiService.getCurrentProviderName()).toBe('mock');
      const switched = aiService.setProvider('ollama');
      expect(switched).toBe(true);
      expect(aiService.getCurrentProviderName()).toBe('ollama');

      // Invalid provider should return false and not switch
      const invalidSwitch = aiService.setProvider('non-existent');
      expect(invalidSwitch).toBe(false);
      expect(aiService.getCurrentProviderName()).toBe('ollama');
    });

    it('should fall back to mock response when provider throws an error', async () => {
      // Create a broken provider
      const originalProvider = aiService.currentProvider;
      aiService.currentProvider = {
        getName: () => 'broken',
        chat: async () => { throw new Error('API connection refused'); }
      };

      const result = await aiService.generateResponse('Hello');
      expect(result.fallback).toBe(true);
      expect(result.response).toContain('API connection refused');

      aiService.currentProvider = originalProvider;
    });

    it('should fall back to mock vision when provider throws a vision error', async () => {
      const originalProvider = aiService.currentProvider;
      aiService.currentProvider = {
        getName: () => 'broken-vision',
        analyzeImage: async () => { throw new Error('Vision service unavailable'); }
      };

      const result = await aiService.analyzeImage('data:image/png;base64,abc', 'Describe this');
      expect(result.fallback).toBe(true);
      expect(result.response).toContain('Vision service unavailable');

      aiService.currentProvider = originalProvider;
    });
  });

  describe('Mock Provider', () => {
    it('should report configured=true', () => {
      const mock = aiService.providers.mock;
      expect(mock.isConfigured()).toBe(true);
      expect(mock.getName()).toBe('mock');
    });

    it('should return context-aware responses', async () => {
      const mock = aiService.providers.mock;
      const helloRes = await mock.chat('hello there');
      expect(helloRes.response).toContain('AEGIS');

      const timeRes = await mock.chat('what is the time?');
      expect(timeRes.response).toContain('time is');

      const helpRes = await mock.chat('help me with coding');
      expect(helpRes.response).toContain('Capabilities include');
    });

    it('should perform simulated OCR and code identification on images', async () => {
      const mock = aiService.providers.mock;
      const ocrRes = await mock.analyzeImage('dummy-img', 'extract text from this document');
      expect(ocrRes.response).toContain('OCR Extracted Text');

      const codeRes = await mock.analyzeImage('dummy-img', 'analyze this code');
      expect(codeRes.response).toContain('Code Identified');
    });
  });

  describe('Gemini Provider Configuration & Fallbacks', () => {
    it('should detect unconfigured state when API key is empty', async () => {
      const gemini = new GeminiProvider();
      gemini.apiKey = '';
      expect(gemini.isConfigured()).toBe(false);

      await expect(gemini.chat('ping')).rejects.toThrow('Gemini API key not configured');
      await expect(gemini.analyzeImage('img')).rejects.toThrow('Gemini API key not configured');
    });

    it('should have candidate fallback models defined', () => {
      const gemini = new GeminiProvider();
      expect(gemini.model).toBeDefined();
      expect(gemini.baseUrl).toContain('googleapis.com');
    });

    it('reports a deterministic provider error for a non-retryable API response', async () => {
      const gemini = new GeminiProvider();
      gemini.apiKey = 'mock-gemini-key';
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'invalid request' } })
      });
      try {
        await expect(gemini.chat('hello')).rejects.toThrow('invalid request');
        expect(global.fetch).toHaveBeenCalledTimes(1);
      } finally {
        global.fetch = originalFetch;
      }
    });
  });

  describe('OpenAI Provider Configuration', () => {
    it('should detect unconfigured state when API key is empty', async () => {
      const openai = new OpenAIProvider();
      openai.apiKey = '';
      expect(openai.isConfigured()).toBe(false);

      await expect(openai.chat('ping')).rejects.toThrow('OpenAI API key not configured');
      await expect(openai.analyzeImage('img')).rejects.toThrow('OpenAI API key not configured');
    });

    it('surfaces HTTP errors without contacting a real OpenAI service', async () => {
      const openai = new OpenAIProvider();
      openai.apiKey = 'mock-openai-key';
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: { message: 'service unavailable' } })
      });
      try {
        await expect(openai.chat('hello')).rejects.toThrow('service unavailable');
        expect(global.fetch).toHaveBeenCalledTimes(1);
      } finally {
        global.fetch = originalFetch;
      }
    });
  });

  describe('Ollama Provider Configuration', () => {
    it('should report correct default endpoint and model', () => {
      const ollama = new OllamaProvider();
      expect(ollama.baseUrl).toBe('http://localhost:11434');
      expect(ollama.model).toBe('llama3.2');
      expect(ollama.isConfigured()).toBe(true);
    });

    it('maps an unavailable local Ollama service to an actionable error', async () => {
      const ollama = new OllamaProvider();
      const originalFetch = global.fetch;
      const unavailable = new Error('connection refused');
      unavailable.code = 'ECONNREFUSED';
      global.fetch = jest.fn().mockRejectedValue(unavailable);
      try {
        await expect(ollama.chat('hello')).rejects.toThrow('Ollama is not running');
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
