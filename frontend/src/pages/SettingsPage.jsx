import React, { useState, useEffect } from 'react';
import { getSystemStatus } from '../api/health.api';
import StatusBadge from '../components/common/StatusBadge';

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

      {/* System Status */}
      <div className="settings-section">
        <h3>System Status</h3>
        <div className="settings-card">
          {loading ? (
            <div className="settings-row"><span className="text-dimmed">Loading...</span></div>
          ) : systemStatus ? (
            <>
              <div className="settings-row">
                <span>Backend</span>
                <StatusBadge label={systemStatus.backend || 'unknown'} variant={systemStatus.backend === 'online' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Database</span>
                <StatusBadge label={systemStatus.database || 'unknown'} variant={systemStatus.database === 'connected' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Voice</span>
                <StatusBadge label={systemStatus.voice || 'unknown'} variant={systemStatus.voice === 'browser-based' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Vision</span>
                <StatusBadge label={systemStatus.vision || 'unknown'} variant={systemStatus.vision === 'online' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Skills</span>
                <StatusBadge label={systemStatus.skills || 'unknown'} variant="available" />
              </div>
            </>
          ) : (
            <div className="settings-row">
              <span>Backend</span>
              <StatusBadge label="Disconnected" variant="coming-soon" />
            </div>
          )}
        </div>
      </div>

      {/* AI Provider */}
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
              label={systemStatus?.ai === 'online' ? 'Active' : systemStatus?.ai === 'mock' ? 'Mock Mode' : 'Unknown'}
              variant={systemStatus?.ai === 'online' ? 'available' : 'coming-soon'}
            />
          </div>
        </div>
      </div>

      {/* Available Providers */}
      {systemStatus?.ai_providers && (
        <div className="settings-section">
          <h3>Available AI Providers</h3>
          <div className="settings-card">
            {systemStatus.ai_providers.map((p) => (
              <div className="settings-row" key={p.name}>
                <div>
                  <span style={{ textTransform: 'capitalize' }}>{p.name}</span>
                  {p.model && <span className="text-dimmed" style={{ marginLeft: '0.5rem', fontSize: '0.8rem' }}>({p.model})</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {p.active && <StatusBadge label="Active" variant="available" />}
                  <StatusBadge
                    label={p.configured ? 'Configured' : 'Not Configured'}
                    variant={p.configured ? 'available' : 'coming-soon'}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-dimmed" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Configure AI providers in the backend <code>.env</code> file. Set <code>AI_PROVIDER</code> to switch the active provider.
          </p>
        </div>
      )}

      {/* About */}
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
