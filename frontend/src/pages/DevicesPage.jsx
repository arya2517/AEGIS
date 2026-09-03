import React from 'react';

export default function DevicesPage() {
  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Device Management</h2>
      <p style={{ color: '#ccc' }}>AEGIS can manage supported smart devices on your network when explicitly authorized.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center' }}>
        <h3>No devices connected</h3>
        <button 
          disabled 
          title="Coming Soon — Device scanning requires explicit permission and will be available in a future update"
          style={{ backgroundColor: '#1e1f2a', color: '#888', padding: '0.75rem 1.5rem', border: 'none', borderRadius: '4px', marginTop: '1rem', cursor: 'not-allowed' }}
        >
          Scan for Devices
        </button>
      </div>

      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px', marginTop: '2rem' }}>
        <h3 style={{ marginTop: 0 }}>Supported Device Types</h3>
        <ul style={{ listStyleType: 'none', padding: 0 }}>
          {['Smart Lights', 'Smart Plugs', 'Smart TVs', 'IoT Devices'].map(device => (
            <li key={device} style={{ margin: '1rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#08090d', padding: '1rem', borderRadius: '4px', border: '1px solid #1e1f2a' }}>
              <span>{device}</span>
              <span style={{ backgroundColor: '#1e1f2a', color: '#a855f7', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.8rem' }}>
                Coming Soon
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p style={{ fontSize: '0.9rem', color: '#888', marginTop: '2rem', textAlign: 'center' }}>
        All device access requires your explicit authorization and is fully auditable.
      </p>
    </div>
  );
}
