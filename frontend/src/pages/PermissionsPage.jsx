import React, { useState } from 'react';

export default function PermissionsPage() {
  const [micState, setMicState] = useState('Not Configured');

  const requestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicState('Granted');
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      setMicState('Denied');
    }
  };

  const perms = [
    { id: 'mic', name: 'Microphone', desc: 'Allow AEGIS to hear your voice commands.' },
    { id: 'cam', name: 'Camera', desc: 'Allow AEGIS to see for vision tasks.' },
    { id: 'screen', name: 'Screen Capture', desc: 'Allow AEGIS to see your screen for workflow analysis.' },
    { id: 'health', name: 'Health Data', desc: 'Access to fitness and sleep metrics.' },
    { id: 'loc', name: 'Location', desc: 'Access to your current location.' },
    { id: 'net', name: 'Network Access', desc: 'Allow AEGIS to scan local network.' },
    { id: 'dev', name: 'Device Control', desc: 'Allow AEGIS to control smart home devices.' },
    { id: 'contacts', name: 'Contacts', desc: 'Access to your address book.' },
    { id: 'files', name: 'Files', desc: 'Access to local filesystem.' },
    { id: 'notif', name: 'Notifications', desc: 'Allow AEGIS to send system notifications.' },
    { id: 'ext', name: 'External Services', desc: 'Connect to third party APIs.' },
  ];

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Permissions</h2>
      <p style={{ color: '#ccc', marginBottom: '2rem' }}>Control exactly what AEGIS can access.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {perms.map(p => {
          const isMic = p.id === 'mic';
          const state = isMic ? micState : 'Not Configured';
          return (
            <div key={p.id} className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ flex: '1 1 300px' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#fff' }}>{p.name}</h4>
                <p style={{ margin: 0, color: '#888', fontSize: '0.9rem' }}>{p.desc}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <span style={{ 
                  fontSize: '0.9rem', 
                  fontWeight: 'bold',
                  color: state === 'Granted' ? '#3cff9b' : (state === 'Denied' ? '#ff3c3c' : '#888') 
                }}>
                  {state}
                </span>
                {isMic ? (
                  <button 
                    onClick={requestMic} 
                    disabled={state === 'Granted'}
                    style={{ 
                      backgroundColor: state === 'Granted' ? '#1e1f2a' : '#7c3cff', 
                      color: state === 'Granted' ? '#888' : 'white', 
                      padding: '0.5rem 1rem', 
                      border: 'none', 
                      borderRadius: '4px', 
                      cursor: state === 'Granted' ? 'not-allowed' : 'pointer' 
                    }}
                  >
                    {state === 'Granted' ? 'Revoke' : 'Grant'}
                  </button>
                ) : (
                  <button 
                    disabled 
                    style={{ backgroundColor: '#1e1f2a', color: '#555', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: 'not-allowed' }}
                  >
                    Configure
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
