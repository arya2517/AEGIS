import React, { useState, useEffect } from 'react';
import { getSystemStatus } from '../api/health.api';
import { getSettings, updateSettings } from '../api/settings.api';
import StatusBadge from '../components/common/StatusBadge';

export default function SettingsPage() {
  const [systemStatus, setSystemStatus] = useState(null);
  const [settings, setSettings] = useState({
    ai_provider: 'mock',
    theme: 'dark',
    privacy_mode: 'balanced'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [statusData, settingsData] = await Promise.all([
          getSystemStatus().catch(() => null),
          getSettings().catch(() => ({}))
        ]);
        if (isMounted) {
          setSystemStatus(statusData);
          if (settingsData && Object.keys(settingsData).length > 0) {
            setSettings(prev => ({ ...prev, ...settingsData }));
          }
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleProviderChange = async (newProvider) => {
    setSaving(true);
    try {
      await updateSettings({ ai_provider: newProvider });
      setSettings(prev => ({ ...prev, ai_provider: newProvider }));
      setSavedMessage(`Active AI provider changed to ${newProvider}`);
      const freshStatus = await getSystemStatus();
      setSystemStatus(freshStatus);
    } catch (err) {
      setSavedMessage(`Failed to update provider: ${err.message}`);
    } finally {
      setSaving(false);
      setTimeout(() => setSavedMessage(null), 3500);
    }
  };

  const handleSettingUpdate = async (key, value) => {
    setSaving(true);
    try {
      await updateSettings({ [key]: value });
      setSettings(prev => ({ ...prev, [key]: value }));
      setSavedMessage(`Updated ${key} successfully`);
    } catch (err) {
      setSavedMessage(`Update failed: ${err.message}`);
    } finally {
      setSaving(false);
      setTimeout(() => setSavedMessage(null), 3000);
    }
  };

  return (
    <div className="settings-page">
      <h2>System & User Settings</h2>

      {savedMessage && (
        <div style={{ backgroundColor: '#18241d', color: '#3cff9b', padding: '0.75rem 1.25rem', borderRadius: '4px', border: '1px solid #235836', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {savedMessage}
        </div>
      )}

      {/* System Status */}
      <div className="settings-section">
        <h3>Subsystem Status</h3>
        <div className="settings-card">
          {loading ? (
            <div className="settings-row"><span className="text-dimmed">Loading system telemetry...</span></div>
          ) : systemStatus ? (
            <>
              <div className="settings-row">
                <span>Backend Core</span>
                <StatusBadge label={systemStatus.backend || 'unknown'} variant={systemStatus.backend === 'online' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Database (SQLite)</span>
                <StatusBadge label={systemStatus.database || 'unknown'} variant={systemStatus.database === 'connected' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Voice Interface</span>
                <StatusBadge label={systemStatus.voice || 'browser-based'} variant="available" />
              </div>
              <div className="settings-row">
                <span>Vision Engine</span>
                <StatusBadge label={systemStatus.vision || 'online'} variant={systemStatus.vision === 'online' ? 'available' : 'coming-soon'} />
              </div>
              <div className="settings-row">
                <span>Skills Registry</span>
                <StatusBadge label={systemStatus.skills || '3 available'} variant="available" />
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

      {/* AI Provider Switcher */}
      <div className="settings-section">
        <h3>AI Provider Control</h3>
        <div className="settings-card">
          <div className="settings-row">
            <div>
              <span style={{ fontWeight: 'bold' }}>Active AI Engine</span>
              <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>Select which provider answers queries and vision requests</div>
            </div>
            <select
              value={settings.ai_provider}
              onChange={(e) => handleProviderChange(e.target.value)}
              disabled={saving}
              style={{
                backgroundColor: '#08090d',
                color: '#fff',
                border: '1px solid #2e2f3d',
                padding: '0.5rem 1rem',
                borderRadius: '4px',
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              <option value="mock">Mock Provider (Local Fallback)</option>
              <option value="gemini">Google Gemini (Multimodal 2.0)</option>
              <option value="openai">OpenAI (GPT-4o Mini)</option>
              <option value="ollama">Ollama (Local LLaMA)</option>
            </select>
          </div>

          <div className="settings-row">
            <span>Provider Status</span>
            <StatusBadge
              label={systemStatus?.ai === 'online' ? 'Active & Configured' : systemStatus?.ai === 'mock' ? 'Mock Mode (Safe)' : 'Unknown'}
              variant={systemStatus?.ai === 'online' ? 'available' : 'coming-soon'}
            />
          </div>
        </div>
      </div>

      {/* Available AI Providers List */}
      {systemStatus?.ai_providers && (
        <div className="settings-section">
          <h3>Registered AI Providers</h3>
          <div className="settings-card">
            {systemStatus.ai_providers.map((p) => (
              <div className="settings-row" key={p.name}>
                <div>
                  <span style={{ textTransform: 'capitalize', fontWeight: p.active ? 'bold' : 'normal' }}>{p.name}</span>
                  {p.model && <span className="text-dimmed" style={{ marginLeft: '0.5rem', fontSize: '0.8rem' }}>({p.model})</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {p.active && <StatusBadge label="Active" variant="available" />}
                  <StatusBadge
                    label={p.configured ? 'API Key Configured' : 'No Key'}
                    variant={p.configured ? 'available' : 'coming-soon'}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-dimmed" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Set <code>OPENAI_API_KEY</code> or <code>GEMINI_API_KEY</code> in <code>backend/.env</code> to unlock live cloud AI models.
          </p>
        </div>
      )}

      {/* Application Preferences */}
      <div className="settings-section">
        <h3>Preferences & Privacy</h3>
        <div className="settings-card">
          <div className="settings-row">
            <div>
              <span>Color Theme</span>
              <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>UI theme appearance</div>
            </div>
            <select
              value={settings.theme || 'dark'}
              onChange={(e) => handleSettingUpdate('theme', e.target.value)}
              style={{ backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.4rem 0.8rem', borderRadius: '4px' }}
            >
              <option value="dark">AEGIS Dark (Default)</option>
              <option value="midnight">Midnight OLED</option>
            </select>
          </div>

          <div className="settings-row">
            <div>
              <span>Privacy Mode</span>
              <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>Local memory retention and external data policy</div>
            </div>
            <select
              value={settings.privacy_mode || 'balanced'}
              onChange={(e) => handleSettingUpdate('privacy_mode', e.target.value)}
              style={{ backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.4rem 0.8rem', borderRadius: '4px' }}
            >
              <option value="balanced">Balanced (Encrypted Local Storage + AI)</option>
              <option value="strict">Strict (Zero External Calls)</option>
            </select>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="settings-section">
        <h3>System Details</h3>
        <div className="settings-card">
          <div className="settings-row">
            <span>Version</span>
            <span className="text-dimmed">0.2.0 (All Modules Integrated)</span>
          </div>
          <div className="settings-row">
            <span>Project</span>
            <span className="text-dimmed">AEGIS — Personal AI Assistant</span>
          </div>
          <div className="settings-row">
            <span>Architect & Author</span>
            <span className="text-dimmed">Arya Solanki</span>
          </div>
          <div className="settings-row">
            <span>License</span>
            <span className="text-dimmed">ISC License</span>
          </div>
        </div>
      </div>
    </div>
  );
}
