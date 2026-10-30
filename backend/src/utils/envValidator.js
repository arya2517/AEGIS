/**
 * AEGIS Production Environment Variable Validator
 * 
 * Validates configuration at startup without exposing secret values in logs.
 * Enforces production safety gates when NODE_ENV === 'production'.
 */

const logger = require('./logger');

const VALID_NODE_ENVS = ['development', 'production', 'test'];
const VALID_AI_PROVIDERS = ['mock', 'gemini', 'openai', 'ollama'];
const VALID_LOG_LEVELS = ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'];

function validateEnvironment(options = {}) {
  const isProduction = process.env.NODE_ENV === 'production';
  const errors = [];
  const warnings = [];

  // 1. Validate PORT
  if (process.env.PORT) {
    const port = parseInt(process.env.PORT, 10);
    if (isNaN(port) || port < 1 || port > 65535) {
      errors.push(`Invalid PORT "${process.env.PORT}". Must be an integer between 1 and 65535.`);
    }
  }

  // 2. Validate NODE_ENV
  if (process.env.NODE_ENV && !VALID_NODE_ENVS.includes(process.env.NODE_ENV)) {
    warnings.push(`Unrecognized NODE_ENV "${process.env.NODE_ENV}". Recommended: "development", "production", or "test".`);
  }

  // 3. Validate AI_PROVIDER
  if (process.env.AI_PROVIDER) {
    if (!VALID_AI_PROVIDERS.includes(process.env.AI_PROVIDER)) {
      errors.push(`Invalid AI_PROVIDER "${process.env.AI_PROVIDER}". Must be one of: ${VALID_AI_PROVIDERS.join(', ')}.`);
    } else if (process.env.AI_PROVIDER === 'gemini') {
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim().length === 0) {
        if (isProduction) {
          warnings.push('AI_PROVIDER is set to "gemini" but GEMINI_API_KEY is not configured. System will operate in fallback mock mode.');
        }
      }
    } else if (process.env.AI_PROVIDER === 'openai') {
      if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.trim().length === 0) {
        if (isProduction) {
          warnings.push('AI_PROVIDER is set to "openai" but OPENAI_API_KEY is not configured. System will operate in fallback mock mode.');
        }
      }
    }
  }

  // 4. Validate AI_TIMEOUT_MS
  if (process.env.AI_TIMEOUT_MS) {
    const timeout = parseInt(process.env.AI_TIMEOUT_MS, 10);
    if (isNaN(timeout) || timeout <= 0) {
      errors.push(`Invalid AI_TIMEOUT_MS "${process.env.AI_TIMEOUT_MS}". Must be a positive integer in milliseconds.`);
    }
  }

  // 5. Validate LOG_LEVEL
  if (process.env.LOG_LEVEL && !VALID_LOG_LEVELS.includes(process.env.LOG_LEVEL)) {
    warnings.push(`Unrecognized LOG_LEVEL "${process.env.LOG_LEVEL}". Supported levels: ${VALID_LOG_LEVELS.join(', ')}.`);
  }

  // 6. Validate HOST
  if (process.env.HOST) {
    const host = process.env.HOST.trim();
    if (host === '0.0.0.0' && isProduction) {
      warnings.push('HOST is set to 0.0.0.0. Ensure AEGIS is protected by firewall or private network gateway.');
    }
  }

  // 7. Validate CORS_ORIGIN
  if (process.env.CORS_ORIGIN) {
    try {
      new URL(process.env.CORS_ORIGIN);
    } catch {
      errors.push(`Invalid CORS_ORIGIN "${process.env.CORS_ORIGIN}". Must be a valid absolute URL (e.g. "http://localhost:5173").`);
    }
  }

  // Log findings safely (never printing secrets)
  for (const w of warnings) {
    logger.warn(`[CONFIG WARNING] ${w}`);
  }

  if (errors.length > 0) {
    for (const e of errors) {
      logger.error(`[CONFIG ERROR] ${e}`);
    }
    if (options.exitOnError && isProduction) {
      logger.error('Startup aborted due to invalid production environment configuration.');
      process.exit(1);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Return sanitized environment metadata for health checks without exposing secrets
 */
function getSanitizedConfigSummary() {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '127.0.0.1',
    aiProvider: process.env.AI_PROVIDER || 'mock',
    aiTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '30000', 10),
    corsOriginConfigured: !!process.env.CORS_ORIGIN,
    geminiKeyConfigured: !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    openaiKeyConfigured: !!(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()),
    adminPasswordConfigured: !!(process.env.AEGIS_ADMIN_PASSWORD && process.env.AEGIS_ADMIN_PASSWORD.trim())
  };
}

module.exports = {
  validateEnvironment,
  getSanitizedConfigSummary
};
