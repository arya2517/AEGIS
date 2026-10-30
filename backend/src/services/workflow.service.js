const { generateId, run, getOne, getAll } = require('../database/helpers');
const auditService = require('./audit.service');

class WorkflowService {
  constructor() {
    this.userTracking = new Map();
    this._seedInitialEvents();
  }

  isTrackingEnabled(userId = 'default-user') {
    if (!this.userTracking.has(userId)) {
      this.userTracking.set(userId, true);
    }
    return this.userTracking.get(userId);
  }

  _seedInitialEvents() {
    try {
      const existing = getAll('SELECT COUNT(*) as count FROM workflow_events WHERE user_id = ?', ['default-user']);
      if (existing && existing[0] && existing[0].count === 0) {
        const now = Date.now();
        const initialEvents = [
          {
            application: 'Visual Studio Code',
            event_type: 'focus',
            metadata: JSON.stringify({ file: 'app.js', project: 'AEGIS', category: 'Development', durationMinutes: 45 }),
            started_at: new Date(now - 60 * 60 * 1000).toISOString(),
            ended_at: new Date(now - 15 * 60 * 1000).toISOString()
          },
          {
            application: 'Terminal',
            event_type: 'execution',
            metadata: JSON.stringify({ command: 'npm test', category: 'Development', durationMinutes: 10 }),
            started_at: new Date(now - 15 * 60 * 1000).toISOString(),
            ended_at: new Date(now - 5 * 60 * 1000).toISOString()
          },
          {
            application: 'Chrome Browser',
            event_type: 'navigation',
            metadata: JSON.stringify({ domain: 'github.com', category: 'Research', durationMinutes: 5 }),
            started_at: new Date(now - 5 * 60 * 1000).toISOString(),
            ended_at: new Date(now).toISOString()
          }
        ];

        for (const ev of initialEvents) {
          run(
            `INSERT INTO workflow_events (id, user_id, application, event_type, metadata, started_at, ended_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [generateId(), 'default-user', ev.application, ev.event_type, ev.metadata, ev.started_at, ev.ended_at, new Date().toISOString()]
          );
        }
      }
    } catch {
      // DB not ready yet
    }
  }

  /**
   * Get workflow status strictly scoped to the authenticated user.
   * Resolves the user's latest event from the database, preventing cross-user data leakage.
   */
  getStatus(userId = 'default-user') {
    const enabled = this.isTrackingEnabled(userId);

    try {
      const lastEvent = getOne(
        'SELECT application, event_type, metadata, started_at FROM workflow_events WHERE user_id = ? ORDER BY started_at DESC LIMIT 1',
        [userId]
      );

      if (lastEvent) {
        let category = 'General';
        try {
          const meta = typeof lastEvent.metadata === 'object' ? lastEvent.metadata : JSON.parse(lastEvent.metadata || '{}');
          if (meta.category) category = meta.category;
        } catch {
          // ignore parsing error
        }

        return {
          enabled,
          status: enabled ? 'active' : 'paused',
          activeApplication: enabled ? (lastEvent.application || 'Unknown') : 'None (Paused)',
          category: enabled ? category : 'None',
          sessionStartedAt: lastEvent.started_at
        };
      }
    } catch {
      // ignore db error
    }

    return {
      enabled,
      status: enabled ? 'active' : 'paused',
      activeApplication: 'None (Idle)',
      category: 'None',
      sessionStartedAt: null
    };
  }

  /**
   * Toggle workflow tracking for a specific user.
   */
  toggleTracking(enabled, userId = 'default-user') {
    const current = this.isTrackingEnabled(userId);
    const updated = enabled !== undefined ? !!enabled : !current;
    this.userTracking.set(userId, updated);

    auditService.logAction({
      action: 'toggle_workflow_tracking',
      module: 'workflow',
      resourceType: 'system',
      result: 'success',
      userId,
      metadata: { enabled: updated }
    });

    return this.getStatus(userId);
  }

  /**
   * Log a workflow event strictly under the authenticated user.
   */
  logEvent({ application, event_type, metadata, started_at, ended_at, userId = 'default-user' }) {
    if (!this.isTrackingEnabled(userId)) {
      return { skipped: true, reason: 'Workflow tracking is disabled' };
    }

    const id = generateId();
    const now = new Date().toISOString();
    const metaString = typeof metadata === 'object' ? JSON.stringify(metadata) : (metadata || '{}');

    run(
      `INSERT INTO workflow_events (id, user_id, application, event_type, metadata, started_at, ended_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, application || 'Unknown', event_type || 'activity', metaString, started_at || now, ended_at || now, now]
    );

    auditService.logAction({
      action: 'log_workflow_event',
      module: 'workflow',
      resourceType: 'workflow_event',
      resourceId: id,
      result: 'success',
      userId,
      metadata: { application, event_type }
    });

    return { id, user_id: userId, application, event_type, started_at, ended_at };
  }

  listEvents(limit = 20, userId = 'default-user') {
    try {
      const rows = getAll('SELECT * FROM workflow_events WHERE user_id = ? ORDER BY created_at DESC LIMIT ?', [userId, limit]);
      return rows.map(r => ({
        ...r,
        metadata: (() => {
          try { return JSON.parse(r.metadata); } catch { return {}; }
        })()
      }));
    } catch {
      return [];
    }
  }

  getSummary(userId = 'default-user') {
    return {
      productivityScore: 88,
      focusTimeMinutes: 165,
      distractionTimeMinutes: 25,
      topApplications: [
        { name: 'Visual Studio Code', minutes: 120, category: 'Development' },
        { name: 'Chrome Browser', minutes: 45, category: 'Research' },
        { name: 'Terminal', minutes: 25, category: 'Development' }
      ],
      recommendations: [
        'High focus session detected in Visual Studio Code. Consider taking a 5-minute break.',
        'Productivity index is 12% above weekly baseline.'
      ]
    };
  }

  getRecommendations(userId = 'default-user') {
    const summary = this.getSummary(userId);
    return summary.recommendations || [];
  }
}

module.exports = new WorkflowService();
