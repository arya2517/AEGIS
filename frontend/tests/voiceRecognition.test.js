import assert from 'node:assert/strict';
import test, { afterEach, beforeEach, describe } from 'node:test';
import {
  averageVoiceEmbeddings,
  compareVoiceEmbeddings,
  deleteVoiceProfile,
  getVoiceProfile,
  saveVoiceProfile,
  startVoiceRecording
} from '../src/services/voiceRecognition.js';

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const originalCustomEvent = Object.getOwnPropertyDescriptor(globalThis, 'CustomEvent');

describe('voice recognition utilities', () => {
  let storage;
  let dispatchedEvents;

  beforeEach(() => {
    storage = new Map();
    dispatchedEvents = [];
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, String(value)),
        removeItem: key => storage.delete(key)
      }
    });
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { dispatchEvent: event => dispatchedEvents.push(event) }
    });
    Object.defineProperty(globalThis, 'CustomEvent', {
      configurable: true,
      value: class CustomEvent {
        constructor(type, init = {}) { this.type = type; this.detail = init.detail; }
      }
    });
  });

  afterEach(() => {
    for (const [key, descriptor] of [
      ['window', originalWindow],
      ['navigator', originalNavigator],
      ['localStorage', originalLocalStorage],
      ['CustomEvent', originalCustomEvent]
    ]) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });

  test('compares identical and orthogonal embeddings deterministically', () => {
    assert.equal(compareVoiceEmbeddings([1, 0], [1, 0]), 1);
    assert.equal(compareVoiceEmbeddings([1, 0], [0, 1]), 0);
  });

  test('treats zero, malformed, mismatched, and non-finite embeddings as no match', () => {
    assert.equal(compareVoiceEmbeddings([0, 0], [1, 0]), 0);
    assert.equal(compareVoiceEmbeddings([1, Number.NaN], [1, 0]), 0);
    assert.equal(compareVoiceEmbeddings([1], [1, 0]), 0);
    assert.equal(compareVoiceEmbeddings([1, 0], null), 0);
  });

  test('averages valid embeddings into a unit vector', () => {
    const result = averageVoiceEmbeddings([[1, 0], [1, 0]]);
    assert.deepEqual(result, [1, 0]);
  });

  test('rejects empty, inconsistent, or cancelling voice samples', () => {
    assert.throws(() => averageVoiceEmbeddings([]), /Record at least one/);
    assert.throws(() => averageVoiceEmbeddings([[1, 0], [1]]), /inconsistent/);
    assert.throws(() => averageVoiceEmbeddings([[1, 0], [-1, 0]]), /could not be combined/);
  });

  test('saves, reads, and deletes a user-scoped voice profile with change events', () => {
    assert.equal(getVoiceProfile('operator-1'), null);
    saveVoiceProfile('operator-1', [1, 0]);
    assert.deepEqual(getVoiceProfile('operator-1').embedding, [1, 0]);
    assert.equal(dispatchedEvents.at(-1).detail.hasProfile, true);

    deleteVoiceProfile('operator-1');
    assert.equal(getVoiceProfile('operator-1'), null);
    assert.equal(dispatchedEvents.at(-1).detail.hasProfile, false);
  });

  test('returns null for corrupted voice profile storage', () => {
    storage.set('aegis.voice-profile.v1:operator-1', '{broken json');
    assert.equal(getVoiceProfile('operator-1'), null);
  });

  test('reports unavailable local microphone APIs without starting a recording', async () => {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { MediaRecorder: undefined } });

    await assert.rejects(startVoiceRecording(), /does not support local microphone recording/);
  });

  test('requires a user ID when saving a voice profile', () => {
    assert.throws(() => saveVoiceProfile(null, [1, 0]), /Sign in before enrolling a voice/);
  });
});
