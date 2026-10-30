/**
 * AEGIS Context Builder Service
 * 
 * Prepares clean, token-budgeted conversational context for AI providers.
 * Features:
 * 1. Eliminates user message duplication between stored history and current prompt.
 * 2. Enforces alternating conversational turn invariants (critical for Gemini API).
 * 3. Applies deterministic token budgeting (keeps most recent turns within context budget).
 * 4. Isolates retrieved persistent memories as reference data.
 */

const systemInstructionService = require('./systemInstruction.service');

class ContextBuilderService {
  constructor() {
    this.defaultHistoryTokenBudget = 4000; // ~16,000 characters
  }

  /**
   * Approximate token count based on character and word count (~4 chars per token).
   * @param {string} text
   * @returns {number}
   */
  estimateTokens(text) {
    if (!text || typeof text !== 'string') return 0;
    return Math.ceil(text.length / 4);
  }

  /**
   * Sanitizes and deduplicates conversation history against the incoming user message.
   * @param {string} currentMessage
   * @param {Array<{role: string, content: string}>} rawHistory
   * @param {number} [maxTokens]
   * @returns {Array<{role: string, content: string}>}
   */
  cleanHistory(currentMessage, rawHistory = [], maxTokens = this.defaultHistoryTokenBudget) {
    if (!Array.isArray(rawHistory) || rawHistory.length === 0) {
      return [];
    }

    // Clone to prevent mutating caller array
    const history = rawHistory
      .filter(m => m && (m.role === 'user' || m.role === 'assistant' || m.role === 'model'))
      .map(m => ({
        role: m.role === 'assistant' ? 'assistant' : m.role === 'model' ? 'assistant' : 'user',
        content: String(m.content || '').trim()
      }))
      .filter(m => m.content.length > 0);

    // AUD-01 Fix: If the last message in history is identical to the current user message,
    // pop it so it is not sent twice (since currentMessage is appended as the active turn).
    if (history.length > 0) {
      const last = history[history.length - 1];
      if (last.role === 'user' && last.content === currentMessage.trim()) {
        history.pop();
      }
    }

    // Token budgeting from most recent backwards
    const budgeted = [];
    let accumulatedTokens = 0;

    for (let i = history.length - 1; i >= 0; i--) {
      const msgTokens = this.estimateTokens(history[i].content);
      if (accumulatedTokens + msgTokens > maxTokens && budgeted.length > 0) {
        break;
      }
      budgeted.unshift(history[i]);
      accumulatedTokens += msgTokens;
    }

    return budgeted;
  }

  /**
   * Builds the request payload for Google Gemini API (`contents` + `systemInstruction`).
   * Enforces alternating 'user' / 'model' roles required by Generative Language API.
   * 
   * @param {string} currentMessage
   * @param {Object} context
   * @param {Array} [context.history]
   * @param {Array<string>} [context.memories]
   * @param {Object} [context.preferences]
   * @returns {{ systemInstruction: Object, contents: Array<{role: string, parts: Array<{text: string}>}> }}
   */
  buildGeminiContext(currentMessage, context = {}) {
    const memories = Array.isArray(context.memories) ? context.memories : [];
    const history = this.cleanHistory(currentMessage, context.history);

    const systemText = systemInstructionService.getSystemInstruction({
      memories,
      userPreferences: context.preferences,
      mode: context.mode
    });

    const contents = [];

    // Process history ensuring proper alternating roles
    for (const item of history) {
      const geminiRole = item.role === 'assistant' ? 'model' : 'user';
      if (contents.length > 0 && contents[contents.length - 1].role === geminiRole) {
        // Merge consecutive same-role messages to satisfy Gemini API constraints
        contents[contents.length - 1].parts[0].text += `\n\n${item.content}`;
      } else {
        contents.push({
          role: geminiRole,
          parts: [{ text: item.content }]
        });
      }
    }

    // Active current message
    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents[contents.length - 1].parts[0].text += `\n\n${currentMessage}`;
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: currentMessage }]
      });
    }

    return {
      systemInstruction: {
        parts: [{ text: systemText }]
      },
      contents
    };
  }

  /**
   * Builds the standard messages array for OpenAI and Ollama (`role: system | user | assistant`).
   * 
   * @param {string} currentMessage
   * @param {Object} context
   * @param {Array} [context.history]
   * @param {Array<string>} [context.memories]
   * @param {Object} [context.preferences]
   * @returns {Array<{role: string, content: string}>}
   */
  buildStandardMessages(currentMessage, context = {}) {
    const memories = Array.isArray(context.memories) ? context.memories : [];
    const history = this.cleanHistory(currentMessage, context.history);

    const systemText = systemInstructionService.getSystemInstruction({
      memories,
      userPreferences: context.preferences,
      mode: context.mode
    });

    const messages = [];

    // System prompt
    messages.push({ role: 'system', content: systemText });

    // History
    for (const item of history) {
      messages.push({
        role: item.role === 'assistant' ? 'assistant' : 'user',
        content: item.content
      });
    }

    // Active user prompt
    messages.push({ role: 'user', content: currentMessage });

    return messages;
  }
}

module.exports = new ContextBuilderService();
