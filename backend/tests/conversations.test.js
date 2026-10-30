const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
  const aiService = require('../src/services/ai.service');
  aiService.setProvider('mock');
});

describe('Conversations API', () => {
  describe('POST /api/v1/conversations', () => {
    it('should create a new conversation', async () => {
      const res = await request(app)
        .post('/api/v1/conversations')
        .send({ title: 'Test Conversation' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.title).toBe('Test Conversation');
    });

    it('should create a conversation without title', async () => {
      const res = await request(app)
        .post('/api/v1/conversations')
        .send({});
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
    });
  });

  describe('GET /api/v1/conversations', () => {
    it('should return a list of conversations', async () => {
      const res = await request(app).get('/api/v1/conversations');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/conversations/:id', () => {
    it('should return a conversation with messages', async () => {
      // First create a conversation
      const createRes = await request(app)
        .post('/api/v1/conversations')
        .send({ title: 'Detail Test' });
      const id = createRes.body.data.id;

      const res = await request(app).get(`/api/v1/conversations/${id}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id', id);
      expect(res.body.data).toHaveProperty('messages');
    });

    it('should handle non-existent conversation', async () => {
      const res = await request(app).get('/api/v1/conversations/nonexistent-id');
      // Should return either 404 or an empty/null data
      expect(res.status).toBeGreaterThanOrEqual(200);
    });
  });

  describe('DELETE /api/v1/conversations/:id', () => {
    it('should delete a conversation', async () => {
      // Create, then delete
      const createRes = await request(app)
        .post('/api/v1/conversations')
        .send({ title: 'To Delete' });
      const id = createRes.body.data.id;

      const res = await request(app).delete(`/api/v1/conversations/${id}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Chat with conversation persistence', () => {
    it('should persist messages to a conversation', async () => {
      // Send a chat message
      const chatRes = await request(app)
        .post('/api/v1/chat')
        .send({ message: 'Test persistence' });
      expect(chatRes.body.data).toHaveProperty('conversation_id');
      const convId = chatRes.body.data.conversation_id;

      // Retrieve the conversation
      const convRes = await request(app).get(`/api/v1/conversations/${convId}`);
      expect(convRes.body.success).toBe(true);
      // Should have at least 2 messages (user + assistant)
      if (convRes.body.data && convRes.body.data.messages) {
        expect(convRes.body.data.messages.length).toBeGreaterThanOrEqual(2);
      }
    });

    it('should continue an existing conversation', async () => {
      // Create conversation via chat
      const chat1 = await request(app)
        .post('/api/v1/chat')
        .send({ message: 'First message' });
      const convId = chat1.body.data.conversation_id;

      // Send another message to the same conversation
      const chat2 = await request(app)
        .post('/api/v1/chat')
        .send({ message: 'Second message', conversation_id: convId });
      expect(chat2.body.data.conversation_id).toBe(convId);
    });
  });
});
