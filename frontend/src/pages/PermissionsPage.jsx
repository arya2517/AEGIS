import React, { useState, useEffect, useCallback } from 'react';
import StatusBadge from '../components/common/StatusBadge';

const permissionDefs = [
  { id: 'microphone', name: 'Microphone', desc: 'Voice input and commands', browserAPI: 'microphone' },
  { id: 'camera', name: 'Camera', desc: 'Visual analysis and recognition', browserAPI: 'camera' },
  { id: 'notifications', name: 'Notifications', desc: 'System notifications', browserAPI: 'notifications' },
  { id: 'geolocation', name: 'Location', desc: 'Location-based services', browserAPI: 'geolocation' },
  { id: 'screen_capture', name: 'Screen Capture', desc: 'Screen analysis and workflow', browserAPI: null },
  { id: 'health_data', name: 'Health Data', desc: 'Health and sleep tracking', browserAPI: null },
  { id: 'network_access', name: 'Network Access', desc: 'Device discovery and control', browserAPI: null },
  { id: 'device_control', name: 'Device Control', desc: 'Smart device management', browserAPI: null },
  { id: 'contacts', name: 'Contacts', desc: 'Contact information access', browserAPI: null },
  { id: 'files', name: 'Files', desc: 'File system access', browserAPI: null },
  { id: 'external_services', name: 'External Services', desc: 'Third-party API access', browserAPI: null },
];

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);

  const checkBrowserPermissions = useCallback(async () => {
    const states = {};
    for (const perm of permissionDefs) {
      if (perm.browserAPI && navigator.permissions) {
        try {
          if (perm.browserAPI === 'notifications') {
            states[perm.id] = Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'prompt';
          } else if (perm.browserAPI === 'geolocation') {
            const result = await navigator.permissions.query({ name: 'geolocation' });
            states[perm.id] = result.state;
          } else {
            const result = await navigator.permissions.query({ name: perm.browserAPI });
            states[perm.id] = result.state;
          }
        } catch {
          states[perm.id] = 'unknown';
        }
      } else {
        states[perm.id] = 'not-available';
      }
    }
    setPermissions(states);
    setLoading(false);
  }, []);

  useEffect(() => {
    checkBrowserPermissions();
  }, [checkBrowserPermissions]);

  const requestPermission = async (perm) => {
    try {
      if (perm.browserAPI === 'microphone') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
      } else if (perm.browserAPI === 'camera') {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(t => t.stop());
      } else if (perm.browserAPI === 'notifications') {
        await Notification.requestPermission();
      } else if (perm.browserAPI === 'geolocation') {
        navigator.geolocation.getCurrentPosition(() => {}, () => {});
      }
      // Re-check after request
      setTimeout(checkBrowserPermissions, 500);
    } catch {
      setTimeout(checkBrowserPermissions, 500);
    }
  };

  const getVariant = (state) => {
    if (state === 'granted') return 'available';
    if (state === 'denied') return 'coming-soon';
    return 'coming-soon';
  };

  const getLabel = (state) => {
    if (state === 'granted') return 'Granted';
    if (state === 'denied') return 'Denied';
    if (state === 'prompt') return 'Not Requested';
    if (state === 'not-available') return 'Not Available';
    return 'Unknown';
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Permissions</h2>
      <p className="text-dimmed">Control exactly what AEGIS can access. All permissions are user-controlled and revocable.</p>

      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '0', borderRadius: '8px', marginTop: '1.5rem' }}>
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <span className="text-dimmed">Checking permissions...</span>
          </div>
        ) : (
          permissionDefs.map((perm, i) => (
            <div key={perm.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '1rem 1.5rem', borderBottom: i < permissionDefs.length - 1 ? '1px solid #1e1f2a' : 'none',
              flexWrap: 'wrap', gap: '0.5rem'
            }}>
              <div>
                <div style={{ fontWeight: 600 }}>{perm.name}</div>
                <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>{perm.desc}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <StatusBadge label={getLabel(permissions[perm.id])} variant={getVariant(permissions[perm.id])} />
                {perm.browserAPI && permissions[perm.id] !== 'granted' && permissions[perm.id] !== 'denied' && (
                  <button
                    onClick={() => requestPermission(perm)}
                    style={{
                      background: '#7c3cff', color: 'white', border: 'none',
                      borderRadius: '6px', padding: '0.35rem 0.75rem', cursor: 'pointer', fontSize: '0.8rem'
                    }}
                  >
                    Grant
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{
        backgroundColor: 'rgba(60, 255, 155, 0.05)', border: '1px solid rgba(60, 255, 155, 0.15)',
        borderRadius: '8px', padding: '1rem 1.5rem', marginTop: '2rem', color: '#8b8fa3', fontSize: '0.85rem'
      }}>
        <strong style={{ color: '#3cff9b' }}>Privacy First:</strong> All permissions are explicitly requested, individually controllable, and fully auditable. AEGIS never accesses any resource without your authorization.
      </div>
    </div>
  );
}
