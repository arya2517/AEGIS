const { generateId, run, getAll } = require('../database/helpers');
const auditService = require('./audit.service');

class HealthDataService {
  constructor() {
    this._seedInitialRecords();
  }

  _seedInitialRecords() {
    try {
      const existing = getAll('SELECT COUNT(*) as count FROM health_records WHERE user_id = ?', ['default-user']);
      if (existing && existing[0] && existing[0].count === 0) {
        const now = new Date();
        const records = [
          {
            source: 'Smartwatch',
            record_type: 'steps',
            value: JSON.stringify({ count: 7420, goal: 10000, distance_km: 5.2 }),
            recorded_at: now.toISOString()
          },
          {
            source: 'Sleep Tracker',
            record_type: 'sleep',
            value: JSON.stringify({ hours: 7.5, deep_hours: 1.8, rem_hours: 2.1, score: 85 }),
            recorded_at: new Date(now.getTime() - 8 * 3600 * 1000).toISOString()
          },
          {
            source: 'Fitness Tracker',
            record_type: 'heart_rate',
            value: JSON.stringify({ resting_bpm: 62, avg_bpm: 74, min: 58, max: 122 }),
            recorded_at: now.toISOString()
          },
          {
            source: 'Manual Log',
            record_type: 'hydration',
            value: JSON.stringify({ glasses: 6, goal_glasses: 8, ml: 1500 }),
            recorded_at: now.toISOString()
          }
        ];

        for (const r of records) {
          run(
            `INSERT INTO health_records (id, user_id, source, record_type, value, recorded_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [generateId(), 'default-user', r.source, r.record_type, r.value, r.recorded_at, now.toISOString()]
          );
        }
      }
    } catch {
      // DB not ready yet
    }
  }

  getSummary(userId = 'default-user') {
    try {
      const records = getAll('SELECT * FROM health_records WHERE user_id = ? ORDER BY recorded_at DESC', [userId]);
      
      let steps = { count: 8140, goal: 10000, distance_km: 5.7 };
      let sleep = { hours: 7.4, score: 86, quality: 'Good' };
      let heartRate = { resting_bpm: 64, avg_bpm: 72 };
      let hydration = { glasses: 6, goal: 8 };

      for (const r of records) {
        try {
          const val = JSON.parse(r.value);
          if (r.record_type === 'steps' && val.count) steps = val;
          if (r.record_type === 'sleep' && val.hours) sleep = val;
          if (r.record_type === 'heart_rate' && val.resting_bpm) heartRate = val;
          if (r.record_type === 'hydration' && val.glasses) hydration = val;
        } catch {
          // ignore parsing error
        }
      }

      return {
        date: new Date().toISOString().split('T')[0],
        status: 'synced',
        metrics: {
          steps,
          sleep,
          heartRate,
          hydration
        },
        sources: [
          { name: 'Smartwatch', connected: true, lastSync: '10 minutes ago' },
          { name: 'Sleep Tracker', connected: true, lastSync: 'Morning' },
          { name: 'Fitness Tracker', connected: true, lastSync: '25 minutes ago' },
          { name: 'Smartphone Health APIs', connected: false, lastSync: null }
        ]
      };
    } catch {
      return {
        date: new Date().toISOString().split('T')[0],
        status: 'offline',
        metrics: { steps: { count: 0 }, sleep: { hours: 0 }, heartRate: {}, hydration: {} },
        sources: []
      };
    }
  }

  listRecords(type, limit = 50, userId = 'default-user') {
    try {
      let sql = 'SELECT * FROM health_records WHERE user_id = ?';
      const params = [userId];
      if (type) {
        sql += ' AND record_type = ?';
        params.push(type);
      }
      sql += ' ORDER BY recorded_at DESC LIMIT ?';
      params.push(limit);
      return getAll(sql, params).map(r => ({
        ...r,
        value: (() => {
          try { return JSON.parse(r.value); } catch { return r.value; }
        })()
      }));
    } catch {
      return [];
    }
  }

  addRecord({ source, record_type, value, recorded_at, userId = 'default-user' }) {
    const id = generateId();
    const now = new Date().toISOString();
    const valString = typeof value === 'object' ? JSON.stringify(value) : String(value);

    run(
      `INSERT INTO health_records (id, user_id, source, record_type, value, recorded_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, source || 'Manual Entry', record_type, valString, recorded_at || now, now]
    );

    auditService.logAction({
      action: 'add_health_record',
      module: 'health',
      resourceType: 'health_record',
      resourceId: id,
      result: 'success',
      userId,
      metadata: { record_type, source }
    });

    return {
      id,
      user_id: userId,
      source: source || 'Manual Entry',
      record_type,
      value,
      recorded_at: recorded_at || now,
      created_at: now
    };
  }

  syncSource(source, userId = 'default-user') {
    const now = new Date().toISOString();
    let simulatedData;

    switch (source.toLowerCase()) {
      case 'smartwatch':
        simulatedData = { count: Math.floor(7000 + Math.random() * 3000), goal: 10000 };
        this.addRecord({ source: 'Smartwatch', record_type: 'steps', value: simulatedData, userId });
        break;
      case 'sleep tracker':
        simulatedData = { hours: +(6.5 + Math.random() * 2).toFixed(1), score: Math.floor(75 + Math.random() * 20) };
        this.addRecord({ source: 'Sleep Tracker', record_type: 'sleep', value: simulatedData, userId });
        break;
      case 'fitness tracker':
        simulatedData = { resting_bpm: Math.floor(58 + Math.random() * 10), avg_bpm: Math.floor(70 + Math.random() * 15) };
        this.addRecord({ source: 'Fitness Tracker', record_type: 'heart_rate', value: simulatedData, userId });
        break;
      default:
        simulatedData = { synced: true };
    }

    auditService.logAction({
      action: 'sync_health_source',
      module: 'health',
      resourceType: 'source',
      resourceId: source,
      result: 'success',
      userId,
      metadata: { source }
    });

    return {
      source,
      syncedAt: now,
      status: 'synced',
      message: `Successfully synchronized data from ${source}`
    };
  }

  getInsights(userId = 'default-user') {
    const summary = this.getSummary(userId);
    const insights = [];

    const steps = summary.metrics?.steps?.count || 0;
    if (steps >= 10000) {
      insights.push({
        type: 'achievement',
        title: 'Daily Step Goal Crushed',
        message: `Outstanding! You've logged ${steps.toLocaleString()} steps today, surpassing your 10,000 step milestone.`
      });
    } else {
      insights.push({
        type: 'suggestion',
        title: 'Step Goal In Progress',
        message: `You are at ${steps.toLocaleString()} / 10,000 steps. A 20-minute brisk walk will get you across the finish line.`
      });
    }

    const sleepScore = summary.metrics?.sleep?.score || 0;
    if (sleepScore >= 80) {
      insights.push({
        type: 'positive',
        title: 'Restorative Sleep Cycle',
        message: `Sleep quality score of ${sleepScore}/100 indicates deep recovery. Cognitive performance should be peaked today.`
      });
    }

    return insights;
  }
}

module.exports = new HealthDataService();
