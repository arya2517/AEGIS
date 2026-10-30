const logger = require('../../utils/logger');
const contextBuilder = require('../contextBuilder.service');
const toolOrchestrator = require('../toolOrchestrator.service');

class GeminiProvider {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    this.timeout = parseInt(process.env.AI_TIMEOUT_MS || '60000', 10);
  }

  async chat(message, context = {}) {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in .env');
    }

    const { systemInstruction, contents } = contextBuilder.buildGeminiContext(message, context);

    // Adaptive temperature: lower for code/structured technical queries, 0.7 for general conversation
    const isTechnical = /```|code|function|class|bug|error|fix|debug|sql|api|implement|install|algorithm/i.test(message);
    const temperature = context.temperature !== undefined
      ? Number(context.temperature)
      : (isTechnical ? 0.2 : 0.7);

    const maxOutputTokens = context.maxTokens || 4096;

    const candidateModels = [this.model, 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.6-flash', 'gemini-3.8-flash'].filter((v, i, a) => a.indexOf(v) === i);
    let lastError = null;
    const attemptTimeout = Math.max(30000, this.timeout);
    const tools = context.disableTools ? undefined : toolOrchestrator.getGeminiFunctionDeclarations();

    for (const modelName of candidateModels) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), attemptTimeout);

      try {
        const url = `${this.baseUrl}/models/${modelName}:generateContent?key=${this.apiKey}`;
        
        const requestPayload = {
          contents,
          systemInstruction,
          generationConfig: {
            maxOutputTokens,
            temperature,
          }
        };
        if (tools) requestPayload.tools = tools;

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestPayload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMsg = errorData.error?.message || `Gemini API error: ${response.status}`;
          logger.warn(`Gemini model ${modelName} returned error ${response.status}: ${errorMsg}`);
          lastError = new Error(errorMsg);
          // If rate limited, quota exceeded, high demand, or server error, failover to next candidate model
          if (response.status === 429 || response.status === 503 || response.status === 500 || response.status === 404 ||
              errorMsg.includes('high demand') || errorMsg.includes('overloaded') || errorMsg.includes('Quota exceeded') || errorMsg.includes('rate limit')) {
            continue;
          }
          throw lastError;
        }

        const data = await response.json();
        const parts = data.candidates?.[0]?.content?.parts || [];
        const fnCallPart = parts.find(p => p.functionCall);

        // Function calling dispatch & follow-up turn
        if (fnCallPart && fnCallPart.functionCall) {
          const fnCall = fnCallPart.functionCall;
          const toolResult = await toolOrchestrator.executeTool(fnCall.name, fnCall.args, context.userId || 'default-user');

          const followUpContents = [
            ...contents,
            data.candidates[0].content,
            {
              role: 'user',
              parts: [
                {
                  functionResponse: {
                    name: fnCall.name,
                    response: toolResult
                  }
                }
              ]
            }
          ];

          try {
            const followUpRes = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: followUpContents,
                systemInstruction,
                generationConfig: { maxOutputTokens, temperature }
              }),
              signal: AbortSignal.timeout(attemptTimeout)
            });

            if (followUpRes.ok) {
              const followUpData = await followUpRes.json();
              const followUpReply = followUpData.candidates?.[0]?.content?.parts?.[0]?.text;
              if (followUpReply) {
                return {
                  response: followUpReply,
                  provider: this.getName(),
                  model: modelName,
                  toolUsed: fnCall.name,
                  usage: followUpData.usageMetadata || null
                };
              }
            }
          } catch (followUpErr) {
            logger.warn(`Follow-up tool response generation failed: ${followUpErr.message}`);
          }

          return {
            response: toolResult.success
              ? (typeof toolResult.result === 'object' ? JSON.stringify(toolResult.result, null, 2) : String(toolResult.result))
              : `Tool error: ${toolResult.error}`,
            provider: this.getName(),
            model: modelName,
            toolUsed: fnCall.name
          };
        }

        const reply = parts[0]?.text || 'No response generated';

        return {
          response: reply,
          provider: this.getName(),
          model: modelName,
          usage: data.usageMetadata || null,
        };
      } catch (err) {
        clearTimeout(timeoutId);
        lastError = err;
        const msg = String(err.message || '').toLowerCase();
        const isRetryable = err.name === 'AbortError' ||
                            err.name === 'TimeoutError' ||
                            msg.includes('abort') ||
                            msg.includes('timeout') ||
                            msg.includes('network') ||
                            msg.includes('fetch failed') ||
                            msg.includes('socket') ||
                            msg.includes('econnreset') ||
                            msg.includes('etimedout') ||
                            msg.includes('high demand') ||
                            msg.includes('overloaded') ||
                            msg.includes('quota') ||
                            msg.includes('503') ||
                            msg.includes('429');
        if (isRetryable) {
          logger.warn(`Gemini model ${modelName} failed (${err.message}), trying next candidate...`);
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error('All Gemini model candidates failed');
  }

  async analyzeImage(image, prompt = 'Describe what you see in this image in detail.') {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in .env');
    }

    let mimeType = 'image/jpeg';
    let base64Data = image;

    if (image.startsWith('data:')) {
      const match = image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }
    }

    const contents = [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          }
        ]
      }
    ];

    const candidateModels = [this.model, 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.6-flash'].filter((v, i, a) => a.indexOf(v) === i);
    let lastError = null;
    const attemptTimeout = Math.max(30000, this.timeout);

    for (const modelName of candidateModels) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), attemptTimeout);

      try {
        const url = `${this.baseUrl}/models/${modelName}:generateContent?key=${this.apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            generationConfig: {
              maxOutputTokens: 2048,
              temperature: 0.4
            }
          }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMsg = errorData.error?.message || `Gemini API error: ${response.status}`;
          logger.warn(`Gemini vision model ${modelName} returned error ${response.status}: ${errorMsg}`);
          lastError = new Error(errorMsg);
          if (response.status === 503 || response.status === 429 || response.status === 404 ||
              errorMsg.includes('high demand') || errorMsg.includes('overloaded') || errorMsg.includes('Quota exceeded')) {
            continue;
          }
          throw lastError;
        }

        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No description could be generated.';

        return {
          response: reply,
          provider: this.getName(),
          model: modelName
        };
      } catch (err) {
        clearTimeout(timeoutId);
        lastError = err;
        const msg = String(err.message || '').toLowerCase();
        const isRetryable = err.name === 'AbortError' ||
                            err.name === 'TimeoutError' ||
                            msg.includes('abort') ||
                            msg.includes('timeout') ||
                            msg.includes('network') ||
                            msg.includes('fetch failed') ||
                            msg.includes('socket') ||
                            msg.includes('quota') ||
                            msg.includes('high demand') ||
                            msg.includes('503') ||
                            msg.includes('429');
        if (isRetryable) {
          logger.warn(`Gemini vision model ${modelName} failed (${err.message}), trying next candidate...`);
          continue;
        }
        throw err;
      }
    }

    throw lastError || new Error('All Gemini vision model candidates failed');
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
