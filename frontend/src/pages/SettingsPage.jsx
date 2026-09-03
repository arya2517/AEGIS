import React, { useState, useEffect } from 'react';
import { getSystemStatus } from '../api/health.api';
import StatusBadge from '../components/common/StatusBadge';

const permissionCategories = [
  { id: 'microphone', name: 'Microphone', desc: 'Voice input and commands' },
  { id: 'camera', name: 'Camera', desc: 'Visual analysis and recognition' },
  { id: 'screen_capture', name: 'Screen Capture', desc: 'Screen analysis and workflow' },
  { id: 'health_data', name: 'Health Data', desc: 'Health and sleep tracking' },
  { id: 'location', name: 'Location', desc: 'Location-based services' },
  { id: 'network_access', name: 'Network Access', desc: 'Device discovery and control' },
  { id: 'device_control', name: 'Device Control', desc: 'Smart device management' },
  { id: 'contacts', name: 'Contacts', desc: 'Contact information access' },
  { id: 'files', name: 'Files', desc: 'File system access' },
  { id: 'notifications', name: 'Notifications', desc: 'System notifications' },
  { id: 'external_services', name: 'External Services', desc: 'Third-party API access' },
];

export default function SettingsPage() {
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSystemStatus()
      .then(data => setSystemStatus(data))
      .catch(() => setSystemStatus(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="settings-page">
      <h2>Settings</h2>

      <div className="settings-section">
        <h3>System Status</h3>
        <div className="settings-card">
          {loading ? (
            <div className="settings-row"><span className="text-dimmed">Loading...</span></div>
          ) : systemStatus ? (
            <>
              {Object.entries(systemStatus).map(([key, value]) => (
                <div className="settings-row" key={key}>
                  <span>{key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')}</span>
                  <StatusBadge
                    label={typeof value === 'object' ? value.status || 'unknown' : value}
                    variant={
                      (typeof value === 'string' ? value : value?.status) === 'online' || (typeof value === 'string' ? value : value?.status) === 'connected'
                        ? 'available'
                        : 'coming-soon'
                    }
                  />
                </div>
              ))}
            </>
          ) : (
            <div className="settings-row">
              <span>Backend</span>
              <StatusBadge label="Disconnected" variant="coming-soon" />
            </div>
          )}
        </div>
      </div>

      <div className="settings-section">
        <h3>AI Provider</h3>
        <div className="settings-card">
          <div className="settings-row">
            <span>Active Provider</span>
            <span className="text-dimmed">{systemStatus?.ai_provider || 'Mock (no API key configured)'}</span>
          </div>
          <div className="settings-row">
            <span>Status</span>
            <StatusBadge
              label={systemStatus?.ai === 'online' ? 'Active' : 'Mock Mode'}
              variant={systemStatus?.ai === 'online' ? 'available' : 'coming-soon'}
            />
          </div>
          <div className="settings-row">
            <span className="text-dimmed" style={{ fontSize: '0.85rem' }}>
              Configure AI providers in the backend .env file. Supported: OpenAI, Gemini, Anthropic, Ollama.
            </span>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>Permissions <span className="badge-preview">Foundation</span></h3>
        <div className="settings-card">
          {permissionCategories.map((perm) => (
            <div className="settings-row" key={perm.id}>
              <div>
                <span>{perm.name}</span>
                <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>{perm.desc}</div>
              </div>
              <StatusBadge label="Not Configured" variant="coming-soon" />
            </div>
          ))}
        </div>
      </div>

      <div className="settings-section">
        <h3>About</h3>
        <div className="settings-card">
          <div className="settings-row">
            <span>Version</span>
            <span className="text-dimmed">0.1.0</span>
          </div>
          <div className="settings-row">
            <span>Project</span>
            <span className="text-dimmed">AEGIS — Personal AI Assistant</span>
          </div>
          <div className="settings-row">
            <span>Author</span>
            <span className="text-dimmed">Arya Solanki</span>
          </div>
        </div>
      </div>
    </div>
  );
}
