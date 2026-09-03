const request = require('supertest');

let app;

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('POST /api/v1/chat', () => {
  it('should return a response for a valid message', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: 'Hello AEGIS' })
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('response');
    expect(res.body.data).toHaveProperty('assistant', 'AEGIS');
    expect(res.body.data).toHaveProperty('message_id');
    expect(res.body.data).toHaveProperty('provider');
    expect(typeof res.body.data.response).toBe('string');
    expect(res.body.data.response.length).toBeGreaterThan(0);
  });

  it('should include request_id in response', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: 'Test' });

    expect(res.body).toHaveProperty('request_id');
  });

  it('should return 400 for empty message', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: '' })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toHaveProperty('code');
    expect(res.body.error).toHaveProperty('message');
  });

  it('should return 400 for missing message field', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 for whitespace-only message', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: '   ' })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it('should return 400 for message exceeding max length', async () => {
    const longMessage = 'a'.repeat(10001);
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: longMessage })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should return 400 for non-string message', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: 12345 })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it('should handle content-type correctly', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ message: 'Hello' }))
      .expect(200);

    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/v1/chat — Mock provider responses', () => {
  it('should respond warmly to greetings', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: 'Hello!' });

    expect(res.body.success).toBe(true);
    expect(res.body.data.provider).toBe('mock');
  });

  it('should respond to help requests', async () => {
    const res = await request(app)
      .post('/api/v1/chat')
      .send({ message: 'help me' });

    expect(res.body.success).toBe(true);
    expect(res.body.data.response.length).toBeGreaterThan(10);
  });
});
