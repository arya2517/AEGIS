import React from 'react';

export default function MemoryPage() {
  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Memory</h2>
      <p style={{ color: '#ccc' }}>AEGIS can remember important information when you allow it.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <h3 style={{ marginTop: 0 }}>Status: <span style={{ color: '#a855f7' }}>Memory system is being set up</span></h3>
        
        <p style={{ margin: '1.5rem 0', color: '#ccc' }}>
          <strong>Categories:</strong> Preferences, Projects, Tasks, Workflows, Goals
        </p>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
          <button 
            disabled 
            style={{ backgroundColor: '#1e1f2a', color: '#888', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', cursor: 'not-allowed' }}
          >
            View Memories
          </button>
          <button 
            disabled 
            style={{ backgroundColor: '#331515', color: '#888', padding: '0.5rem 1.5rem', border: '1px solid #5a2020', borderRadius: '4px', cursor: 'not-allowed' }}
          >
            Clear All Memories
          </button>
        </div>
      </div>

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', textAlign: 'center' }}>
        Privacy: All memories are user-controlled, viewable, editable, and deletable.
      </p>
    </div>
  );
}
