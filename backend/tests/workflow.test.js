const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Workflow API', () => {
  it('GET /api/v1/workflow/status should return workflow tracking status', async () => {
    const res = await request(app).get('/api/v1/workflow/status');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('enabled');
  });

  it('POST /api/v1/workflow/toggle should toggle tracking', async () => {
    const res = await request(app)
      .post('/api/v1/workflow/toggle')
      .send({ enabled: false });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.enabled).toBe(false);

    // Toggle back on
    await request(app).post('/api/v1/workflow/toggle').send({ enabled: true });
  });

  it('POST /api/v1/workflow/events should log an activity event', async () => {
    const res = await request(app)
      .post('/api/v1/workflow/events')
      .send({
        application: 'VS Code',
        event_type: 'edit',
        metadata: { project: 'AEGIS' }
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.application).toBe('VS Code');
  });

  it('GET /api/v1/workflow/summary should return productivity breakdown', async () => {
    const res = await request(app).get('/api/v1/workflow/summary');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('productivityScore');
  });

  it('GET /api/v1/workflow/recommendations should return workflow suggestions', async () => {
    const res = await request(app).get('/api/v1/workflow/recommendations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
