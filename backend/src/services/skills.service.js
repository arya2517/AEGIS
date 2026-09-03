class SkillsService {
  constructor() {
    this.skills = new Map();
    this._registerBuiltins();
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
        // Only allow safe math characters
        if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
          throw new Error('Invalid expression. Only numbers and basic math operators allowed.');
        }
        try {
          // Use Function constructor for safe eval of math-only expressions
          const result = new Function('return ' + expr)();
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
