const logger = require('../../utils/logger');
const contextBuilder = require('../contextBuilder.service');

class OpenAIProvider {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this.baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    this.timeout = parseInt(process.env.AI_TIMEOUT_MS || '30000', 10);
  }

  async chat(message, context = {}) {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured. Set OPENAI_API_KEY in .env');
    }

    const messages = contextBuilder.buildStandardMessages(message, context);

    const isTechnical = /```|code|function|class|bug|error|fix|debug|sql|api|implement|install|algorithm/i.test(message);
    const temperature = context.temperature !== undefined
      ? Number(context.temperature)
      : (isTechnical ? 0.2 : 0.7);

    const max_tokens = context.maxTokens || 4096;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens,
          temperature,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || `OpenAI API error: ${response.status}`;
        logger.error('OpenAI API error', { status: response.status, error: errorMsg });
        throw new Error(errorMsg);
      }

      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content || 'No response generated';

      return {
        response: reply,
        provider: this.getName(),
        model: data.model || this.model,
        usage: data.usage || null,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('OpenAI request timed out after ' + this.timeout + 'ms');
      }
      throw err;
    }
  }

  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.') {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured. Set OPENAI_API_KEY in .env');
    }

    const messages = [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          {
            type: 'image_url',
            image_url: {
              url: image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`
            }
          }
        ]
      }
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: 2048
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const reply = data.choices?.[0]?.message?.content || 'No description could be generated.';

      return {
        response: reply,
        provider: this.getName(),
        model: data.model || this.model
      };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error('OpenAI request timed out after ' + this.timeout + 'ms');
      }
      throw err;
    }
  }

  isConfigured() {
    return !!this.apiKey && this.apiKey !== '' && !this.apiKey.startsWith('sk-your');
  }

  getName() {
    return 'openai';
  }

  getInfo() {
    return {
      name: this.getName(),
      configured: this.isConfigured(),
      model: this.model,
    };
  }
}

module.exports = OpenAIProvider;
