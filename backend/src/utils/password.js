const crypto = require('crypto');

const DEFAULT_SCRYPT_PARAMS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 32 * 1024 * 1024
};
const KEY_LEN = 64; // 512 bits

/**
 * Hash a plaintext password using Scrypt with a random salt.
 * Returns format: scrypt$N=16384,r=8,p=1$<salt_hex>$<hash_hex>
 */
function hashPassword(password) {
  return new Promise((resolve, reject) => {
    if (!password || typeof password !== 'string') {
      return reject(new Error('Password must be a non-empty string'));
    }
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, KEY_LEN, DEFAULT_SCRYPT_PARAMS, (err, derivedKey) => {
      if (err) return reject(err);
      const hashStr = `scrypt$N=${DEFAULT_SCRYPT_PARAMS.N},r=${DEFAULT_SCRYPT_PARAMS.r},p=${DEFAULT_SCRYPT_PARAMS.p}$${salt}$${derivedKey.toString('hex')}`;
      resolve(hashStr);
    });
  });
}

/**
 * Synchronous version of hashPassword for initialization and migrations.
 */
function hashPasswordSync(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, KEY_LEN, DEFAULT_SCRYPT_PARAMS);
  return `scrypt$N=${DEFAULT_SCRYPT_PARAMS.N},r=${DEFAULT_SCRYPT_PARAMS.r},p=${DEFAULT_SCRYPT_PARAMS.p}$${salt}$${derivedKey.toString('hex')}`;
}

/**
 * Verify a candidate password against a stored password hash.
 * Constant-time comparison prevents timing attacks.
 */
function verifyPassword(password, storedHash) {
  return new Promise((resolve) => {
    if (!password || !storedHash || typeof password !== 'string' || typeof storedHash !== 'string') {
      return resolve(false);
    }

    // Support scrypt format: scrypt$N=16384,r=8,p=1$<salt>$<hash>
    if (!storedHash.startsWith('scrypt$')) {
      // Legacy or invalid hash format cannot be authenticated
      return resolve(false);
    }

    const parts = storedHash.split('$');
    if (parts.length !== 4) return resolve(false);

    const paramStr = parts[1];
    const salt = parts[2];
    const expectedHashHex = parts[3];

    // Parse params
    const params = { ...DEFAULT_SCRYPT_PARAMS };
    paramStr.split(',').forEach(kv => {
      const [k, v] = kv.split('=');
      if (k === 'N') params.N = parseInt(v, 10);
      if (k === 'r') params.r = parseInt(v, 10);
      if (k === 'p') params.p = parseInt(v, 10);
    });

    const expectedBuf = Buffer.from(expectedHashHex, 'hex');

    crypto.scrypt(password, salt, expectedBuf.length, params, (err, derivedKey) => {
      if (err) return resolve(false);
      if (derivedKey.length !== expectedBuf.length) return resolve(false);
      try {
        const matches = crypto.timingSafeEqual(derivedKey, expectedBuf);
        resolve(matches);
      } catch {
        resolve(false);
      }
    });
  });
}

/**
 * Validate password complexity.
 */
function validatePasswordStrength(password) {
  const errors = [];
  if (!password || typeof password !== 'string') {
    return { valid: false, errors: ['Password is required'] };
  }
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  if (password.length > 128) {
    errors.push('Password must not exceed 128 characters');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one digit');
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  hashPassword,
  hashPasswordSync,
  verifyPassword,
  validatePasswordStrength,
  validatePasswordComplexity: validatePasswordStrength
};
