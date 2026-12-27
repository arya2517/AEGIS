import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { sendChatMessage } from '../src/api/chat.api.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('sends a chat message with conversation context and parses the assistant response', async () => {
  let capturedRequest;
  globalThis.fetch = async (url, options) => {
    capturedRequest = { url, options };
    return {
      ok: true,
      json: async () => ({ success: true, data: { response: 'Hello from AEGIS' } })
    };
  };

  const result = await sendChatMessage('Hello', 'conversation-1');

  assert.equal(capturedRequest.url, 'http://localhost:3000/api/v1/chat');
  assert.deepEqual(JSON.parse(capturedRequest.options.body), {
    message: 'Hello',
    conversation_id: 'conversation-1'
  });
  assert.equal(capturedRequest.options.credentials, 'include');
  assert.equal(result.response, 'Hello from AEGIS');
});

test('returns a typed API error for a rejected chat request', async () => {
  globalThis.fetch = async () => ({
    ok: false,
    status: 503,
    json: async () => ({ error: { code: 'AI_UNAVAILABLE', message: 'Assistant unavailable' } })
  });

  await assert.rejects(sendChatMessage('Hello'), error => {
    assert.equal(error.code, 'AI_UNAVAILABLE');
    assert.equal(error.status, 503);
    assert.equal(error.message, 'Assistant unavailable');
    return true;
  });
});
