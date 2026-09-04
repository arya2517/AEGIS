const logger = require('../../utils/logger');

class GeminiProvider {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    this.timeout = parseInt(process.env.AI_TIMEOUT_MS || '30000', 10);
  }

  async chat(message, context) {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in .env');
    }

    const contents = [];
    
    // Add conversation history
    if (context.history && Array.isArray(context.history)) {
      for (const msg of context.history.slice(-10)) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        });
      }
    }

    // Current message
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: 'You are AEGIS, a helpful personal AI assistant. Be concise, informative, and friendly. If asked about your capabilities, mention that you support chat, voice input, skills (system info, calculator, time), and more features coming soon.' }]
          },
          generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.7,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || `Gemini API error: ${response.status}`;
        logger.error('Gemini API error', { status: response.status, error: errorMsg });
        throw new Error(errorMsg);
      }

      const data = await response.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

      return {
        response: reply,
        provider: this.getName(),
        model: this.model,
        usage: data.usageMetadata || null,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('Gemini request timed out after ' + this.timeout + 'ms');
      }
      throw err;
    }
  }

  isConfigured() {
    return !!this.apiKey && this.apiKey !== '' && !this.apiKey.startsWith('your-');
  }

  getName() {
    return 'gemini';
  }

  getInfo() {
    return {
      name: this.getName(),
      configured: this.isConfigured(),
      model: this.model,
    };
  }
}

module.exports = GeminiProvider;
