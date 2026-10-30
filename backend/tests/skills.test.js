const request = require('supertest');
const app = require('../src/app');

describe('Skills API', () => {
  describe('GET /api/v1/skills', () => {
    it('should return list of available skills', async () => {
      const res = await request(app).get('/api/v1/skills');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
    });

    it('should include system_info skill', async () => {
      const res = await request(app).get('/api/v1/skills');
      const names = res.body.data.map(s => s.name);
      expect(names).toContain('system_info');
      expect(names).toContain('time');
      expect(names).toContain('calculator');
    });
  });

  describe('GET /api/v1/skills/:name', () => {
    it('should return skill details', async () => {
      const res = await request(app).get('/api/v1/skills/time');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('name', 'time');
      expect(res.body.data).toHaveProperty('description');
    });

    it('should return 404 for unknown skill', async () => {
      const res = await request(app).get('/api/v1/skills/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/skills/execute', () => {
    it('should execute time skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'time' });
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('iso');
      expect(res.body.data).toHaveProperty('timezone');
    });

    it('should execute system_info skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'system_info' });
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('platform');
      expect(res.body.data).toHaveProperty('nodeVersion');
    });

    it('should execute calculator skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'calculator', params: { expression: '2+3*4' } });
      expect(res.status).toBe(200);
      expect(res.body.data.result).toBe(14);
    });

    it('should evaluate complex parentheses and power operations in calculator', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'calculator', params: { expression: '(2 + 3) * (2 ^ 3)' } });
      expect(res.status).toBe(200);
      expect(res.body.data.result).toBe(40);
    });

    it('should reject division by zero in calculator', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'calculator', params: { expression: '10 / 0' } });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject unsafe calculator expressions', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'calculator', params: { expression: 'require("fs")' } });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.body.success).toBe(false);
    });

    it('should handle missing skill name', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({});
      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should handle non-existent skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills/execute')
        .send({ name: 'nonexistent_skill' });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.body.success).toBe(false);
    });
  });
});
