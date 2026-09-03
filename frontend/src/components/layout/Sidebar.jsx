import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '◉', available: true },
  { path: '/chat', label: 'Chat', icon: '💬', available: true },
  { path: '/voice', label: 'Voice', icon: '🎙', available: true },
  { path: '/skills', label: 'Skills', icon: '⚡', available: true },
  { path: '/coding', label: 'Coding', icon: '⟨/⟩', available: true },
  { path: '/vision', label: 'Vision', icon: '◇', available: true },
  { path: '/devices', label: 'Devices', icon: '⌁', available: true },
  { path: '/health', label: 'Health & Sleep', icon: '♡', available: true },
  { path: '/workflow', label: 'Workflow', icon: '⚙', available: true },
  { path: '/tasks', label: 'Tasks', icon: '☐', available: true },
  { path: '/memory', label: 'Memory', icon: '🧠', available: true },
  { path: '/permissions', label: 'Permissions', icon: '🔒', available: true },
  { path: '/settings', label: 'Settings', icon: '⚙', available: true },
  { path: '/activity', label: 'Activity Log', icon: '📋', available: true }
];

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button className="mobile-menu-btn" onClick={() => setIsOpen(!isOpen)}>
        ☰
      </button>
      <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setIsOpen(false)}
              end={item.path === '/'}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
