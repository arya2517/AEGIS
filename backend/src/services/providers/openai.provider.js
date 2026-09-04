const logger = require('../../utils/logger');

class OpenAIProvider {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this.baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    this.timeout = parseInt(process.env.AI_TIMEOUT_MS || '30000', 10);
  }

  async chat(message, context) {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured. Set OPENAI_API_KEY in .env');
    }

    const messages = [];
    
    // System prompt
    messages.push({
      role: 'system',
      content: 'You are AEGIS, a helpful personal AI assistant. Be concise, informative, and friendly. If asked about your capabilities, mention that you support chat, voice input, skills (system info, calculator, time), and more features coming soon.'
    });

    // Add conversation history from context if available
    if (context.history && Array.isArray(context.history)) {
      for (const msg of context.history.slice(-10)) { // Last 10 messages for context
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    // Current message
    messages.push({ role: 'user', content: message });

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
          max_tokens: 2048,
          temperature: 0.7,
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
