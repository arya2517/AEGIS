import React, { useState, useEffect, useCallback } from 'react';
import StatusBadge from '../components/common/StatusBadge';
import { getBackendPermissions, grantBackendPermission, revokeBackendPermission } from '../api/permissions.api';

const permissionDefs = [
  { id: 'microphone', name: 'Microphone', desc: 'Voice input and commands', browserAPI: 'microphone' },
  { id: 'camera', name: 'Camera', desc: 'Visual analysis and computer vision', browserAPI: 'camera' },
  { id: 'notifications', name: 'Notifications', desc: 'System alert notifications', browserAPI: 'notifications' },
  { id: 'geolocation', name: 'Location', desc: 'Location-based services & weather', browserAPI: 'geolocation' },
  { id: 'screen_capture', name: 'Screen Capture', desc: 'Screen analysis & workflow intelligence', browserAPI: null },
  { id: 'health_data', name: 'Health Data', desc: 'Health telemetry and sleep tracking', browserAPI: null },
  { id: 'network_access', name: 'Network Access', desc: 'Local device discovery & socket bridges', browserAPI: null },
  { id: 'device_control', name: 'Device Control', desc: 'Smart device execution commands', browserAPI: null },
  { id: 'contacts', name: 'Contacts', desc: 'Address book and contact info access', browserAPI: null },
  { id: 'files', name: 'Files', desc: 'Local workspace file system access', browserAPI: null },
  { id: 'external_services', name: 'External Services', desc: 'Third-party cloud API communication', browserAPI: null },
];

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState(null);

  const checkPermissions = useCallback(async () => {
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
      }
    }

    try {
      const beData = await getBackendPermissions();
      setBackendPerms(beData || {});
      for (const [key, val] of Object.entries(beData || {})) {
        if (!states[key]) {
          states[key] = (val.state || val).toLowerCase();
        }
      }
    } catch {
      // Backend permission service optional fallback
    }

    setPermissions(states);
    setLoading(false);
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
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
        }
      }

      try {
        const beData = await getBackendPermissions();
        if (isMounted) setBackendPerms(beData || {});
        for (const [key, val] of Object.entries(beData || {})) {
          if (!states[key]) {
            states[key] = (val.state || val).toLowerCase();
          }
        }
      } catch {
        // Backend permission service optional fallback
      }

      if (isMounted) {
        setPermissions(states);
        setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const requestBrowserPermission = async (perm) => {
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
      setTimeout(checkPermissions, 500);
    } catch {
      setTimeout(checkPermissions, 500);
    }
  };

  const handleToggleBackend = async (category, shouldGrant) => {
    try {
      if (shouldGrant) {
        await grantBackendPermission(category);
        setStatusMsg(`Granted ${category} permission.`);
      } else {
        await revokeBackendPermission(category);
        setStatusMsg(`Revoked ${category} permission.`);
      }
      await checkPermissions();
    } catch (err) {
      setStatusMsg(`Permission update failed: ${err.message}`);
    } finally {
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  const getVariant = (state) => {
    if (state === 'granted') return 'available';
    if (state === 'denied' || state === 'revoked') return 'coming-soon';
    return 'coming-soon';
  };

  const getLabel = (state) => {
    if (state === 'granted') return 'Granted';
    if (state === 'denied') return 'Denied';
    if (state === 'revoked') return 'Revoked';
    if (state === 'prompt') return 'Not Requested';
    return 'Denied / Revoked';
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Permissions & Access Control</h2>
      <p className="text-dimmed">Control exactly what AEGIS can access. System and browser permissions are individual, auditable, and revocable at any time.</p>

      {statusMsg && (
        <div style={{ backgroundColor: '#18241d', color: '#3cff9b', padding: '0.75rem 1.25rem', borderRadius: '4px', border: '1px solid #235836', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {statusMsg}
        </div>
      )}

      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '0', borderRadius: '8px', marginTop: '1.5rem' }}>
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <span className="text-dimmed">Checking permissions...</span>
          </div>
        ) : (
          permissionDefs.map((perm, i) => {
            const state = permissions[perm.id] || 'denied';
            const isGranted = state === 'granted';

            return (
              <div key={perm.id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '1.1rem 1.5rem', borderBottom: i < permissionDefs.length - 1 ? '1px solid #1e1f2a' : 'none',
                flexWrap: 'wrap', gap: '0.75rem'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{perm.name}</div>
                  <div className="text-dimmed" style={{ fontSize: '0.8rem' }}>{perm.desc}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <StatusBadge label={getLabel(state)} variant={getVariant(state)} />
                  
                  {/* Browser permission button */}
                  {perm.browserAPI && !isGranted && (
                    <button
                      onClick={() => requestBrowserPermission(perm)}
                      style={{
                        background: '#7c3cff', color: 'white', border: 'none',
                        borderRadius: '4px', padding: '0.4rem 0.8rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold'
                      }}
                    >
                      Authorize
                    </button>
                  )}

                  {/* Backend permission toggles */}
                  {!perm.browserAPI && (
                    <button
                      onClick={() => handleToggleBackend(perm.id, !isGranted)}
                      style={{
                        background: isGranted ? '#1e1f2a' : '#7c3cff',
                        color: isGranted ? '#ff5c5c' : '#ffffff',
                        border: isGranted ? '1px solid #382424' : 'none',
                        borderRadius: '4px',
                        padding: '0.4rem 0.8rem',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: 'bold'
                      }}
                    >
                      {isGranted ? 'Revoke' : 'Grant'}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div style={{
        backgroundColor: 'rgba(60, 255, 155, 0.05)', border: '1px solid rgba(60, 255, 155, 0.15)',
        borderRadius: '8px', padding: '1rem 1.5rem', marginTop: '2rem', color: '#8b8fa3', fontSize: '0.85rem'
      }}>
        <strong style={{ color: '#3cff9b' }}>Privacy First:</strong> All permissions are explicitly requested, individually controllable, and fully auditable. AEGIS never accesses any resource or hardware without your explicit authorization.
      </div>
    </div>
  );
}
