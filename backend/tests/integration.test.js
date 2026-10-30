process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'mock';
process.env.LOG_LEVEL = 'error';

const http = require('http');
const { Socket } = require('net');
const database = require('../src/database/connection');
const app = require('../src/app');

beforeAll(async () => {
  await database.initialize();
});

function mockRequest(app, method, url, body = null) {
  return new Promise((resolve) => {
    const socket = new Socket();
    Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' });
    const req = new http.IncomingMessage(socket);
    req.method = method.toUpperCase();
    req.url = url;
    req.ip = '127.0.0.1';

    const hasBody = ['POST', 'PUT', 'PATCH'].includes(req.method) && body !== null;
    const bodyStr = hasBody ? JSON.stringify(body) : '';

    req.headers = {
      'host': 'localhost'
    };

    if (hasBody) {
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = Buffer.byteLength(bodyStr);
    }

    const res = new http.ServerResponse(req);
    let resBody = '';

    res.write = function (chunk) {
      if (chunk) resBody += chunk.toString();
      return true;
    };

    res.end = function (chunk) {
      if (chunk) resBody += chunk.toString();
      let parsed = resBody;
      try { parsed = JSON.parse(resBody); } catch {}
      resolve({ status: res.statusCode, headers: res.getHeaders(), body: parsed });
    };

    setImmediate(() => {
      if (hasBody) {
        req.push(bodyStr);
      }
      req.push(null);
    });

    app(req, res);
  });
}

describe('Full AEGIS System Integration', () => {
  // 1. Health
  it('GET / returns AEGIS info', async () => {
    const res = await mockRequest(app, 'GET', '/');
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('AEGIS');
  });

  it('GET /api/v1/health returns healthy', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('healthy');
  });

  it('GET /api/v1/system/status returns online subsystems', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/system/status');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('ai_providers');
  });

  // 2. Chat
  it('POST /api/v1/chat responds to greeting', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/chat', { message: 'Hello AEGIS' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('response');
  });

  // 3. Vision
  it('POST /api/v1/vision/analyze analyzes image', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/vision/analyze', {
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      prompt: 'Describe image'
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('response');
  });

  it('POST /api/v1/vision/ocr extracts text', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/vision/ocr', {
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('text');
  });

  // 4. Devices
  it('GET /api/v1/devices returns device list', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/devices');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('POST /api/v1/devices/discover returns network devices', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/devices/discover', {});
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  // 5. Health Data
  it('GET /api/v1/health-data/summary returns telemetry', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/health-data/summary');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('metrics');
  });

  it('POST /api/v1/health-data/records saves entry', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/health-data/records', {
      source: 'Test',
      record_type: 'steps',
      value: { count: 8500 }
    });
    expect(res.status).toBe(201);
  });

  // 6. Workflow
  it('GET /api/v1/workflow/status returns monitoring status', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/workflow/status');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('enabled');
  });

  it('GET /api/v1/workflow/summary returns productivity breakdown', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/workflow/summary');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('productivityScore');
  });

  // 7. Permissions
  it('GET /api/v1/permissions returns permission list', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/permissions');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('device_control');
  });

  it('POST /api/v1/permissions/:cat/grant updates state', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/permissions/device_control/grant', {});
    expect(res.status).toBe(200);
    expect(res.body.data.state).toBe('GRANTED');
  });

  // 8. Settings
  it('GET /api/v1/settings returns settings', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/settings');
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
  });

  it('PUT /api/v1/settings updates settings', async () => {
    const res = await mockRequest(app, 'PUT', '/api/v1/settings', { theme: 'midnight' });
    expect(res.status).toBe(200);
    expect(res.body.data.theme).toBe('midnight');
  });

  // 9. Skills
  it('GET /api/v1/skills returns built-in skills', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/skills');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /api/v1/skills/execute executes calculator skill', async () => {
    const res = await mockRequest(app, 'POST', '/api/v1/skills/execute', {
      name: 'calculator',
      params: { expression: '40 + 2' }
    });
    expect(res.status).toBe(200);
    expect(res.body.data.result).toBe(42);
  });

  // 10. Tasks
  it('GET /api/v1/tasks returns task list', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/tasks');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // 11. Memories
  it('GET /api/v1/memories returns memories list', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/memories');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // 12. Audit
  it('GET /api/v1/audit returns audit logs', async () => {
    const res = await mockRequest(app, 'GET', '/api/v1/audit');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
