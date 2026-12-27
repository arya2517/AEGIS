import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const originalEnvironment = {
  NODE_ENV: process.env.NODE_ENV,
  AI_PROVIDER: process.env.AI_PROVIDER,
  DB_PATH: process.env.DB_PATH,
  LOG_LEVEL: process.env.LOG_LEVEL,
  AEGIS_API_KEY: process.env.AEGIS_API_KEY
};

process.env.NODE_ENV = 'test';
process.env.AI_PROVIDER = 'mock';
process.env.DB_PATH = ':memory:';
process.env.LOG_LEVEL = 'error';
delete process.env.AEGIS_API_KEY;

const app = require('../../backend/src/app.js');
const database = require('../../backend/src/database/connection.js');
let backendServer;
let viteServer;
let frontendUrl;

before(async () => {
  await database.initialize();
  backendServer = await new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
    server.once('error', reject);
  });
  const backendAddress = backendServer.address();

  viteServer = await createServer({
    configFile: path.resolve(process.cwd(), 'vite.config.js'),
    root: process.cwd(),
    logLevel: 'silent',
    server: {
      host: '127.0.0.1',
      port: 0,
      strictPort: false,
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${backendAddress.port}`,
          changeOrigin: true
        }
      }
    }
  });
  await viteServer.listen();
  const viteAddress = viteServer.httpServer.address();
  frontendUrl = `http://127.0.0.1:${viteAddress.port}`;
});

after(async () => {
  if (viteServer) await viteServer.close();
  if (backendServer) {
    await new Promise((resolve, reject) => {
      backendServer.close(error => error ? reject(error) : resolve());
    });
  }
  database.close();
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('serves the chat app and completes a chat request through the Vite API proxy', async () => {
  const page = await fetch(`${frontendUrl}/chat`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.match(await page.text(), /<div id="root"><\/div>/);

  const chat = await fetch(`${frontendUrl}/api/v1/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Hello from the browser workflow smoke test' })
  });
  const result = await chat.json();

  assert.equal(chat.status, 200);
  assert.equal(result.success, true);
  assert.ok(result.data.conversation_id);
  assert.match(result.data.response, /AEGIS|received/i);
});
