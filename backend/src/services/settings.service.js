const { generateId, run, getOne, getAll } = require('../database/helpers');
const aiService = require('./ai.service');
const auditService = require('./audit.service');

class SettingsService {
  constructor() {
    this._ensureDefaultSettings();
  }

  _ensureDefaultSettings() {
    try {
      const defaults = [
        { key: 'ai_provider', value: aiService.getCurrentProviderName() || 'mock', description: 'Active AI Provider' },
        { key: 'theme', value: 'dark', description: 'Interface Color Theme' },
        { key: 'privacy_mode', value: 'balanced', description: 'Privacy and data retention mode' },
        { key: 'workflow_tracking', value: 'true', description: 'Enable background productivity intelligence' }
      ];

      for (const d of defaults) {
        const existing = getOne('SELECT id FROM system_settings WHERE key = ?', [d.key]);
        if (!existing) {
          run(
            'INSERT INTO system_settings (id, key, value, description, updated_at) VALUES (?, ?, ?, ?, ?)',
            [generateId(), d.key, d.value, d.description, new Date().toISOString()]
          );
        }
      }
    } catch {
      // DB not ready yet
    }
  }

  getSettings() {
    this._ensureDefaultSettings();
    try {
      const rows = getAll('SELECT key, value, description, updated_at FROM system_settings');
      const settings = {};
      for (const r of rows) {
        settings[r.key] = r.value;
      }
      if (Object.keys(settings).length === 0) {
        return {
          ai_provider: aiService.getCurrentProviderName() || 'mock',
          theme: 'dark',
          privacy_mode: 'balanced',
          workflow_tracking: 'true'
        };
      }
      return settings;
    } catch {
      return {
        ai_provider: aiService.getCurrentProviderName() || 'mock',
        theme: 'dark',
        privacy_mode: 'balanced',
        workflow_tracking: 'true'
      };
    }
  }

  updateSettings(updates) {
    const now = new Date().toISOString();
    const updated = {};

    for (const [key, value] of Object.entries(updates)) {
      const valStr = String(value);
      try {
        const existing = getOne('SELECT id FROM system_settings WHERE key = ?', [key]);
        if (existing) {
          run('UPDATE system_settings SET value = ?, updated_at = ? WHERE key = ?', [valStr, now, key]);
        } else {
          run('INSERT INTO system_settings (id, key, value, description, updated_at) VALUES (?, ?, ?, ?, ?)', [generateId(), key, valStr, '', now]);
        }
      } catch {
        // continue
      }
      updated[key] = valStr;

      // Special action: if ai_provider was updated, switch aiService active provider!
      if (key === 'ai_provider') {
        aiService.setProvider(valStr);
      }
    }

    auditService.logAction({
      action: 'update_settings',
      module: 'settings',
      resourceType: 'system_settings',
      result: 'success',
      metadata: updates
    });

    return this.getSettings();
  }
}

module.exports = new SettingsService();
