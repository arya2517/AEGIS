import React from 'react';

export default function TasksPage() {
  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Tasks</h2>
      <p style={{ color: '#ccc' }}>AEGIS can help manage and organize your tasks.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center' }}>
        <span style={{ backgroundColor: '#1e1f2a', color: '#a855f7', padding: '0.25rem 0.75rem', borderRadius: '12px', fontSize: '0.85rem', display: 'inline-block', marginBottom: '1.5rem' }}>
          Coming Soon
        </span>
        <h3 style={{ margin: '0 0 2rem 0' }}>No tasks yet. Ask AEGIS to create a task for you.</h3>
        
        <div style={{ padding: '3rem', border: '2px dashed #1e1f2a', borderRadius: '8px', color: '#555', backgroundColor: '#08090d' }}>
          Task list placeholder area
        </div>
      </div>
    </div>
  );
}
