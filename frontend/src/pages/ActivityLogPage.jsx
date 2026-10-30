import React, { useState, useEffect } from 'react';
import { listAuditLogs } from '../api/audit.api';

export default function ActivityLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listAuditLogs(100);
      setLogs(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await listAuditLogs(100);
        if (isMounted) setLogs(data || []);
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load activity logs');
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Activity Log</h2>
        <button 
          onClick={loadLogs} 
          style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: '1px solid #7c3cff', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
        >
          Refresh
        </button>
      </div>
      <p style={{ color: '#ccc', marginBottom: '2rem' }}>All AEGIS actions are logged for your review.</p>

      {error && (
        <div style={{ backgroundColor: 'rgba(255, 0, 0, 0.1)', color: '#ff4d4f', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid #ff4d4f' }}>
          {error}
        </div>
      )}
      
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', borderRadius: '8px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#888' }}>
            Loading logs...
          </div>
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#888' }}>
            No activity recorded yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', color: '#ccc' }}>
              <thead>
                <tr style={{ backgroundColor: '#08090d', borderBottom: '1px solid #1e1f2a' }}>
                  <th style={{ padding: '1rem', fontWeight: 'normal', color: '#888' }}>Timestamp</th>
                  <th style={{ padding: '1rem', fontWeight: 'normal', color: '#888' }}>Action</th>
                  <th style={{ padding: '1rem', fontWeight: 'normal', color: '#888' }}>Module</th>
                  <th style={{ padding: '1rem', fontWeight: 'normal', color: '#888' }}>Resource</th>
                  <th style={{ padding: '1rem', fontWeight: 'normal', color: '#888' }}>Result</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, i) => (
                  <tr key={log.id || i} style={{ borderBottom: '1px solid #1e1f2a' }}>
                    <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Recent'}
                    </td>
                    <td style={{ padding: '1rem' }}>{log.action}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', backgroundColor: '#1e1f2a' }}>
                        {log.module}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>{log.resourceType || '-'}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ 
                        fontSize: '0.75rem', 
                        padding: '0.2rem 0.5rem', 
                        borderRadius: '4px', 
                        backgroundColor: log.status === 'success' ? 'rgba(60, 255, 155, 0.1)' : 'rgba(255, 77, 79, 0.1)',
                        color: log.status === 'success' ? '#3cff9b' : '#ff4d4f'
                      }}>
                        {log.status || 'success'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', textAlign: 'center' }}>
        Note: Sensitive content is never stored in audit logs.
      </p>
    </div>
  );
}
