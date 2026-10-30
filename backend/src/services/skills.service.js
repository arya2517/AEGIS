class SkillsService {
  constructor() {
    this.skills = new Map();
    this._registerBuiltins();
  }

  _evaluateMath(expr) {
    if (typeof expr !== 'string' || !expr.trim()) {
      throw new Error('Expression must be a non-empty string');
    }

    // Tokenizer - allow only numbers, basic math operators, parens and whitespace
    const tokens = [];
    let i = 0;
    const str = expr.trim();

    while (i < str.length) {
      const ch = str[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < str.length && /[0-9]/.test(str[i + 1]))) {
        let numStr = '';
        let hasDot = false;
        while (i < str.length && (/[0-9]/.test(str[i]) || (str[i] === '.' && !hasDot))) {
          if (str[i] === '.') hasDot = true;
          numStr += str[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: parseFloat(numStr) });
        continue;
      }
      if ('+-*/%^()'.includes(ch)) {
        tokens.push({ type: 'OP', value: ch });
        i++;
        continue;
      }
      throw new Error(`Invalid character: '${ch}'. Only numbers and math operators are allowed.`);
    }

    if (tokens.length === 0) throw new Error('Empty expression');

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = (expected) => {
      const token = peek();
      if (!token) throw new Error(`Unexpected end of expression${expected ? `, expected '${expected}'` : ''}`);
      if (expected !== undefined && token.value !== expected) {
        throw new Error(`Expected '${expected}' but got '${token.value}'`);
      }
      pos++;
      return token;
    };

    function parseExpression() {
      let left = parseTerm();
      while (peek() && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
        const op = consume().value;
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left /= right;
        } else if (op === '%') {
          if (right === 0) throw new Error('Modulo by zero');
          left %= right;
        }
      }
      return left;
    }

    function parsePower() {
      let left = parseFactor();
      if (peek() && peek().value === '^') {
        consume('^');
        const right = parsePower();
        left = Math.pow(left, right);
      }
      return left;
    }

    function parseFactor() {
      const token = peek();
      if (token && token.value === '-') {
        consume('-');
        return -parseFactor();
      }
      if (token && token.value === '+') {
        consume('+');
        return parseFactor();
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const token = peek();
      if (!token) throw new Error('Unexpected end of expression');
      if (token.type === 'NUMBER') {
        consume();
        return token.value;
      }
      if (token.value === '(') {
        consume('(');
        const val = parseExpression();
        consume(')');
        return val;
      }
      throw new Error(`Unexpected token '${token.value}'`);
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new Error(`Unexpected token '${tokens[pos].value}' at end of expression`);
    }
    if (!Number.isFinite(result)) {
      throw new Error('Mathematical result is not finite');
    }
    return result;
  }

  _registerBuiltins() {
    // Register these skills:
    this.register({
      name: 'system_info',
      description: 'Get system information (OS, uptime, memory)',
      category: 'system',
      permissions: [],
      execute: async () => {
        const os = require('os');
        return {
          platform: os.platform(),
          arch: os.arch(),
          hostname: os.hostname(),
          uptime: Math.floor(os.uptime()) + ' seconds',
          totalMemory: Math.round(os.totalmem() / 1024 / 1024) + ' MB',
          freeMemory: Math.round(os.freemem() / 1024 / 1024) + ' MB',
          cpus: os.cpus().length + ' cores',
          nodeVersion: process.version
        };
      }
    });

    this.register({
      name: 'time',
      description: 'Get current date and time',
      category: 'utility',
      permissions: [],
      execute: async () => {
        const now = new Date();
        return {
          iso: now.toISOString(),
          local: now.toLocaleString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          unix: Math.floor(now.getTime() / 1000)
        };
      }
    });

    this.register({
      name: 'calculator',
      description: 'Evaluate a mathematical expression safely',
      category: 'utility',
      permissions: [],
      execute: async (params) => {
        const expr = params.expression || '';
        try {
          const result = this._evaluateMath(expr);
          return { expression: expr, result };
        } catch (e) {
          throw new Error('Failed to evaluate expression: ' + e.message);
        }
      }
    });
  }

  register(skill) {
    this.skills.set(skill.name, skill);
  }

  list() {
    return Array.from(this.skills.values()).map(s => ({
      name: s.name,
      description: s.description,
      category: s.category,
      permissions: s.permissions
    }));
  }

  get(name) {
    return this.skills.get(name) || null;
  }

  async execute(name, params = {}) {
    const skill = this.skills.get(name);
    if (!skill) throw new Error(`Skill '${name}' not found`);
    return await skill.execute(params);
  }
}

module.exports = new SkillsService();
