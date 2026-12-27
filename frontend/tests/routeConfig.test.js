import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTHENTICATED_ROUTES, ROUTES } from '../src/routeConfig.js';

test('the public auth routes and chat-first landing route are configured', () => {
  assert.equal(ROUTES.home, '/');
  assert.equal(ROUTES.chat, '/chat');
  assert.equal(ROUTES.login, '/login');
  assert.equal(ROUTES.register, '/register');
});

test('every protected feature has a unique direct-navigation route', () => {
  const paths = AUTHENTICATED_ROUTES.map(route => route.path);
  const pages = AUTHENTICATED_ROUTES.map(route => route.page);
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(new Set(pages).size, pages.length);
  assert.deepEqual(paths, [
    '/chat', '/voice', '/devices', '/health', '/vision', '/workflow', '/coding',
    '/tasks', '/memory', '/permissions', '/skills', '/settings', '/account', '/activity'
  ]);
  assert.ok(AUTHENTICATED_ROUTES.every(route => route.path !== ROUTES.home));
});
