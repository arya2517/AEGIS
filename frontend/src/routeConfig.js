export const ROUTES = Object.freeze({
  home: '/',
  login: '/login',
  register: '/register',
  chat: '/chat',
  voice: '/voice',
  devices: '/devices',
  health: '/health',
  vision: '/vision',
  workflow: '/workflow',
  coding: '/coding',
  tasks: '/tasks',
  memory: '/memory',
  permissions: '/permissions',
  skills: '/skills',
  settings: '/settings',
  account: '/account',
  activity: '/activity'
});

export const AUTHENTICATED_ROUTES = Object.freeze([
  { path: ROUTES.chat, page: 'chat' },
  { path: ROUTES.voice, page: 'voice' },
  { path: ROUTES.devices, page: 'devices' },
  { path: ROUTES.health, page: 'health' },
  { path: ROUTES.vision, page: 'vision' },
  { path: ROUTES.workflow, page: 'workflow' },
  { path: ROUTES.coding, page: 'coding' },
  { path: ROUTES.tasks, page: 'tasks' },
  { path: ROUTES.memory, page: 'memory' },
  { path: ROUTES.permissions, page: 'permissions' },
  { path: ROUTES.skills, page: 'skills' },
  { path: ROUTES.settings, page: 'settings' },
  { path: ROUTES.account, page: 'account' },
  { path: ROUTES.activity, page: 'activity' }
]);
