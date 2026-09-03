import React from 'react';

export default function WorkflowPage() {
  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Workflow & Productivity</h2>
      <p style={{ color: '#ccc' }}>When enabled, AEGIS can identify active applications, detect repetitive workflows, and suggest improvements to boost your productivity.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center' }}>
        <h3 style={{ marginTop: 0 }}>Status: <span style={{ color: '#888' }}>Workflow analysis is not enabled</span></h3>
        
        <div style={{ marginTop: '2rem' }}>
          <button 
            disabled 
            style={{ backgroundColor: '#1e1f2a', color: '#888', padding: '0.75rem 1.5rem', border: 'none', borderRadius: '4px', cursor: 'not-allowed', display: 'flex', alignItems: 'center', margin: '0 auto', gap: '0.5rem' }}
          >
            Enable Workflow Analysis
            <span style={{ fontSize: '0.75rem', backgroundColor: '#08090d', padding: '0.2rem 0.5rem', borderRadius: '12px', color: '#a855f7' }}>Coming Soon</span>
          </button>
        </div>
      </div>

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', textAlign: 'center' }}>
        Privacy: Screen and application data is processed locally. Raw data is not stored unless explicitly requested.
      </p>
    </div>
  );
}
