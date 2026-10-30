const request = require('supertest');
const app = require('../src/app');
const database = require('../src/database/connection');

describe('Memory API', () => {
  let memoryId;

  beforeAll(async () => {
    await database.initialize();
  });

  describe('POST /api/v1/memories', () => {
    it('should create a new memory', async () => {
      const res = await request(app)
        .post('/api/v1/memories')
        .send({ content: 'User prefers dark theme', category: 'preferences', importance: 0.8 });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.content).toBe('User prefers dark theme');
      memoryId = res.body.data.id;
    });

    it('should reject memory without content', async () => {
      const res = await request(app)
        .post('/api/v1/memories')
        .send({ category: 'preferences' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/memories', () => {
    it('should return list of memories', async () => {
      const res = await request(app).get('/api/v1/memories');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should filter by category', async () => {
      const res = await request(app).get('/api/v1/memories?category=preferences');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/memories/search', () => {
    it('should search memories by content', async () => {
      const res = await request(app).get('/api/v1/memories/search?q=dark%20theme');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/memories/:id', () => {
    it('should return a specific memory', async () => {
      if (!memoryId) return;
      const res = await request(app).get(`/api/v1/memories/${memoryId}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(memoryId);
    });
  });

  describe('DELETE /api/v1/memories/:id', () => {
    it('should soft-delete a memory', async () => {
      if (!memoryId) return;
      const res = await request(app).delete(`/api/v1/memories/${memoryId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

describe('Audit Log API', () => {
  describe('GET /api/v1/audit', () => {
    it('should return list of audit logs', async () => {
      const res = await request(app).get('/api/v1/audit');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/audit/stats', () => {
    it('should return audit stats', async () => {
      const res = await request(app).get('/api/v1/audit/stats');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
