import React, { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

export default function ActivityLogPage() {
  const [logs, setLogs] = useState([]);
  
  useEffect(() => {
    // Placeholder fetch, since endpoint may not exist yet
    // apiClient.get('/api/v1/audit').then(res => setLogs(res.data)).catch(() => {});
  }, []);

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Activity Log</h2>
      <p style={{ color: '#ccc', marginBottom: '2rem' }}>All AEGIS actions are logged for your review.</p>
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', borderRadius: '8px', overflow: 'hidden' }}>
        {logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#888' }}>
            No activity recorded yet
          </div>
        ) : (
          <ul style={{ listStyleType: 'none', padding: 0, margin: 0 }}>
            {logs.map((log, i) => (
              <li key={i} style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #1e1f2a', color: '#ccc' }}>
                {log.action || JSON.stringify(log)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', textAlign: 'center' }}>
        Note: Sensitive content is never stored in audit logs.
      </p>
    </div>
  );
}
