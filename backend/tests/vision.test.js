const request = require('supertest');

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.AI_PROVIDER = 'mock';
  process.env.LOG_LEVEL = 'error';
  app = require('../src/app');
});

describe('Vision API', () => {
  const sampleBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  it('POST /api/v1/vision/analyze should reject requests without image', async () => {
    const res = await request(app).post('/api/v1/vision/analyze').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/v1/vision/analyze should successfully analyze an image', async () => {
    const res = await request(app)
      .post('/api/v1/vision/analyze')
      .send({ image: sampleBase64, prompt: 'What is this image?' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('response');
    expect(res.body.data.provider).toBe('mock');
  });

  it('POST /api/v1/vision/ocr should extract text from image', async () => {
    const res = await request(app)
      .post('/api/v1/vision/ocr')
      .send({ image: sampleBase64 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('text');
  });
});
