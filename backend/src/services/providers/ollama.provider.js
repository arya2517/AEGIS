const logger = require('../../utils/logger');
const contextBuilder = require('../contextBuilder.service');

class OllamaProvider {
  constructor() {
    this.baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.model = process.env.OLLAMA_MODEL || 'llama3.2';
    this.timeout = parseInt(process.env.AI_TIMEOUT_MS || '60000', 10);
  }

  async chat(message, context = {}) {
    const messages = contextBuilder.buildStandardMessages(message, context);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          messages,
          stream: false,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        logger.error('Ollama API error', { status: response.status, error: errorText });
        throw new Error(`Ollama error: ${response.status} — ${errorText || 'Service unavailable'}`);
      }

      const data = await response.json();
      return {
        response: data.message?.content || 'No response generated',
        provider: this.getName(),
        model: data.model || this.model,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('Ollama request timed out after ' + this.timeout + 'ms');
      }
      if (err.code === 'ECONNREFUSED') {
        throw new Error('Ollama is not running. Start it with: ollama serve');
      }
      throw err;
    }
  }

  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.') {
    let base64Data = image;
    if (image.startsWith('data:')) {
      const match = image.match(/^data:[^;]+;base64,(.+)$/);
      if (match) base64Data = match[1];
    }

    const messages = [
      {
        role: 'user',
        content: prompt,
        images: [base64Data]
      }
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          messages,
          stream: false
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
      }

      const data = await response.json();
      return {
        response: data.message?.content || 'No response generated',
        provider: this.getName(),
        model: data.model || this.model
      };
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  isConfigured() {
    return Boolean(this.baseUrl && this.model);
  }

  async isAvailable() {
    try {
      const r = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
      return r.ok;
    } catch {
      return false;
    }
  }

  getName() {
    return 'ollama';
  }

  getInfo() {
    return {
      name: this.getName(),
      configured: true, // Can't async check in getInfo, assume configured
      model: this.model,
      baseUrl: this.baseUrl,
    };
  }
}

module.exports = OllamaProvider;
