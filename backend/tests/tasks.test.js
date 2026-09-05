const request = require('supertest');
const app = require('../src/app');

describe('Tasks API', () => {
  let taskId;

  describe('POST /api/v1/tasks', () => {
    it('should create a new task', async () => {
      const res = await request(app)
        .post('/api/v1/tasks')
        .send({ title: 'Test Task', description: 'A test task', priority: 'high' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.title).toBe('Test Task');
      expect(res.body.data.priority).toBe('high');
      taskId = res.body.data.id;
    });

    it('should create a task with defaults', async () => {
      const res = await request(app)
        .post('/api/v1/tasks')
        .send({ title: 'Simple Task' });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('pending');
    });
  });

  describe('GET /api/v1/tasks', () => {
    it('should return list of tasks', async () => {
      const res = await request(app).get('/api/v1/tasks');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should filter by status', async () => {
      const res = await request(app).get('/api/v1/tasks?status=pending');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/tasks/:id', () => {
    it('should return a specific task', async () => {
      if (!taskId) return;
      const res = await request(app).get(`/api/v1/tasks/${taskId}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(taskId);
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app).get('/api/v1/tasks/nonexistent');
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/v1/tasks/:id', () => {
    it('should update a task', async () => {
      if (!taskId) return;
      const res = await request(app)
        .put(`/api/v1/tasks/${taskId}`)
        .send({ title: 'Updated Task', priority: 'low' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('POST /api/v1/tasks/:id/complete', () => {
    it('should complete a task', async () => {
      if (!taskId) return;
      const res = await request(app)
        .post(`/api/v1/tasks/${taskId}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('DELETE /api/v1/tasks/:id', () => {
    it('should delete a task', async () => {
      if (!taskId) return;
      const res = await request(app).delete(`/api/v1/tasks/${taskId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
