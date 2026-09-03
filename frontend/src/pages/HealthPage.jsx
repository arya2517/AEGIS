import React from 'react';

export default function HealthPage() {
  const sources = ['Smartwatch', 'Fitness Tracker', 'Smartphone Health APIs', 'Sleep Tracker'];
  
  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Health & Sleep</h2>
      <p style={{ color: '#ccc' }}>AEGIS can analyze health and sleep data from supported devices when explicitly authorized.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <h3 style={{ marginTop: 0 }}>Status: <span style={{ color: '#a855f7' }}>No health data source connected</span></h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginTop: '2rem' }}>
          {sources.map(src => (
            <div key={src} style={{ padding: '1.5rem', backgroundColor: '#08090d', borderRadius: '8px', border: '1px solid #1e1f2a', textAlign: 'center' }}>
              <h4 style={{ margin: '0 0 1rem 0' }}>{src}</h4>
              <span style={{ fontSize: '0.8rem', backgroundColor: '#1e1f2a', color: '#888', padding: '0.25rem 0.75rem', borderRadius: '12px' }}>
                Not Connected
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', backgroundColor: '#13141a', padding: '1.5rem', borderRadius: '8px', border: '1px solid #1e1f2a' }}>
        <p style={{ marginTop: 0 }}><strong>Privacy Notice:</strong> Health data is encrypted, permission-controlled, minimally stored, and can be deleted at any time.</p>
        <p style={{ marginBottom: 0 }}><strong>Note:</strong> AEGIS provides wellness insights only. It does not diagnose diseases or replace medical professionals.</p>
      </div>
    </div>
  );
}
