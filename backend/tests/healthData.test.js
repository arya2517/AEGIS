const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Health Data API', () => {
  it('GET /api/v1/health-data/summary should return health telemetry summary', async () => {
    const res = await request(app).get('/api/v1/health-data/summary');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('metrics');
  });

  it('POST /api/v1/health-data/records should add a new health record', async () => {
    const res = await request(app)
      .post('/api/v1/health-data/records')
      .send({
        source: 'Fitness Watch',
        record_type: 'steps',
        value: { count: 9200, goal: 10000 }
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.record_type).toBe('steps');
  });

  it('POST /api/v1/health-data/sync should sync from named source', async () => {
    const res = await request(app)
      .post('/api/v1/health-data/sync')
      .send({ source: 'Smartwatch' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('synced');
  });

  it('GET /api/v1/health-data/insights should return wellness insights', async () => {
    const res = await request(app).get('/api/v1/health-data/insights');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
