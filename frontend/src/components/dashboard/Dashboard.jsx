import React from 'react';
import { useNavigate } from 'react-router-dom';
import FeatureCard from './FeatureCard';
import ConnectionStatus from '../common/ConnectionStatus';

export default function Dashboard() {
  const navigate = useNavigate();

  const features = [
    { id: 'ai', icon: '◉', title: 'AI Assistant', description: 'Core intelligence and reasoning', status: 'available', path: '/chat' },
    { id: 'voice', icon: '🎙', title: 'Voice', description: 'Speech input and output', status: 'available', path: '/voice' },
    { id: 'skills', icon: '⚡', title: 'Skills', description: 'Built-in tools and utilities', status: 'available', path: '/skills' },
    { id: 'coding', icon: '⟨/⟩', title: 'Coding', description: 'Development assistant', status: 'available', path: '/coding' },
    { id: 'vision', icon: '◇', title: 'Vision', description: 'Visual perception', status: 'available', path: '/vision' },
    { id: 'devices', icon: '⌁', title: 'Devices', description: 'Local hardware control', status: 'available', path: '/devices' },
    { id: 'health', icon: '♡', title: 'Health & Sleep', description: 'Wellness tracking', status: 'available', path: '/health' },
    { id: 'workflow', icon: '⚙', title: 'Workflow', description: 'Task automation', status: 'available', path: '/workflow' }
  ];

  return (
    <div className="dashboard-content">
      <section className="welcome-section">
        <h1 className="gradient-text">Hello, I'm AEGIS.</h1>
        <p>Your secure, local-first intelligence.</p>
        <ConnectionStatus />
      </section>
      
      <section className="features-grid">
        {features.map((f) => (
          <FeatureCard 
            key={f.id}
            icon={f.icon}
            title={f.title}
            description={f.description}
            status={f.status}
            onClick={() => f.path && navigate(f.path)}
          />
        ))}
      </section>

      <section className="quick-chat" onClick={() => navigate('/chat')}>
        <div className="quick-chat-input">
          <span>Ask AEGIS anything...</span>
          <button className="btn-send">→</button>
        </div>
      </section>
    </div>
  );
}
