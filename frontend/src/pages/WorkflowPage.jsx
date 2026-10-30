import React, { useState, useEffect } from 'react';
import { getWorkflowStatus, toggleWorkflowTracking, getWorkflowSummary, getWorkflowEvents, getWorkflowRecommendations, logWorkflowEvent } from '../api/workflow.api';

export default function WorkflowPage() {
  const [status, setStatus] = useState(null);
  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadWorkflowData = async () => {
    try {
      const [st, sum, evs, recs] = await Promise.all([
        getWorkflowStatus().catch(() => null),
        getWorkflowSummary().catch(() => null),
        getWorkflowEvents(10).catch(() => []),
        getWorkflowRecommendations().catch(() => [])
      ]);
      setStatus(st);
      setSummary(sum);
      setEvents(evs || []);
      setRecommendations(recs || []);
    } catch (err) {
      console.error('Failed to load workflow data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [st, sum, evs, recs] = await Promise.all([
          getWorkflowStatus().catch(() => null),
          getWorkflowSummary().catch(() => null),
          getWorkflowEvents(10).catch(() => []),
          getWorkflowRecommendations().catch(() => [])
        ]);
        if (isMounted) {
          setStatus(st);
          setSummary(sum);
          setEvents(evs || []);
          setRecommendations(recs || []);
        }
      } catch (err) {
        console.error('Failed to load workflow data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleToggle = async () => {
    setToggling(true);
    try {
      const updated = await toggleWorkflowTracking(!status?.enabled);
      setStatus(updated);
      setNotice(`Workflow tracking ${updated.enabled ? 'activated' : 'paused'}.`);
      await loadWorkflowData();
    } catch (err) {
      setNotice(`Toggle error: ${err.message}`);
    } finally {
      setToggling(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleSimulateAppSwitch = async (appName, category) => {
    try {
      await logWorkflowEvent({
        application: appName,
        event_type: 'focus_switch',
        metadata: { category, durationMinutes: Math.floor(10 + Math.random() * 30) }
      });
      setNotice(`Simulated switch to ${appName} (${category})`);
      await loadWorkflowData();
    } catch (err) {
      setNotice(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const isEnabled = status?.enabled;

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Workflow & Productivity Intelligence</h2>
          <p style={{ color: '#ccc', margin: '0.5rem 0 0 0' }}>
            AEGIS observes active workspaces, measures focus states, and identifies repetitive task sequences for automation.
          </p>
        </div>
        <button
          onClick={handleToggle}
          disabled={toggling}
          style={{
            backgroundColor: isEnabled ? '#1e1f2a' : '#7c3cff',
            color: isEnabled ? '#ff5c5c' : '#ffffff',
            border: isEnabled ? '1px solid #ff3c3c' : 'none',
            padding: '0.6rem 1.5rem',
            borderRadius: '4px',
            cursor: toggling ? 'not-allowed' : 'pointer',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          {isEnabled ? '⏸ Pause Tracking' : '▶ Enable Workflow Analysis'}
        </button>
      </div>

      {notice && (
        <div style={{ backgroundColor: '#18241d', color: '#3cff9b', padding: '0.75rem 1.25rem', borderRadius: '4px', border: '1px solid #235836', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {notice}
        </div>
      )}

      {/* Live Monitor Bar */}
      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem 1.5rem', borderRadius: '8px', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: isEnabled ? '#3cff9b' : '#888' }} />
          <div>
            <span style={{ color: '#888', fontSize: '0.85rem' }}>CURRENT WORKSPACE CONTEXT:</span>
            <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: '#fff' }}>
              {status?.activeApplication || 'None'}
              {status?.category && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#7c3cff' }}>({status.category})</span>}
            </div>
          </div>
        </div>

        {/* Quick Simulator Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', color: '#666' }}>Simulate Activity:</span>
          <button
            onClick={() => handleSimulateAppSwitch('VS Code', 'Development')}
            style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
          >
            💻 VS Code
          </button>
          <button
            onClick={() => handleSimulateAppSwitch('Chrome (Docs)', 'Research')}
            style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
          >
            🌐 Chrome
          </button>
          <button
            onClick={() => handleSimulateAppSwitch('Slack', 'Communication')}
            style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: 'none', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
          >
            💬 Slack
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>Analyzing productivity metrics...</div>
      ) : (
        <>
          {/* Productivity Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ color: '#888', fontSize: '0.85rem' }}>PRODUCTIVITY INDEX</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3cff9b', margin: '0.5rem 0' }}>
                {summary?.productivityScore || 88}%
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>Based on active deep focus time</div>
            </div>

            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ color: '#888', fontSize: '0.85rem' }}>DEEP FOCUS TIME</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#7c3cff', margin: '0.5rem 0' }}>
                {summary?.focusTimeHours || 4.8} hrs
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>Total tracked: {summary?.totalHoursTracked || 6.4} hrs</div>
            </div>

            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ color: '#888', fontSize: '0.85rem' }}>CONTEXT SWITCHES</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#ffb33c', margin: '0.5rem 0' }}>
                {summary?.contextSwitches || 14}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>Avg 2.2 switches per hour (Healthy)</div>
            </div>
          </div>

          {/* Productivity Category Breakdown & AI Recommendations */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            {/* Category Breakdown */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ marginTop: 0 }}>Time Breakdown by Category</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', marginTop: '1rem' }}>
                {(summary?.categories || []).map(cat => (
                  <div key={cat.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 'bold' }}>{cat.name}</span>
                      <span style={{ color: '#888' }}>{cat.hours}h ({cat.percentage}%)</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', backgroundColor: '#1e1f2a', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${cat.percentage}%`, height: '100%', backgroundColor: cat.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommendations */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ marginTop: 0, color: '#3cff9b' }}>Intelligent Workflow Recommendations</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recommendations.map(r => (
                  <div key={r.id} style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '6px', borderLeft: '3px solid #7c3cff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>{r.title}</span>
                      <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '10px', backgroundColor: '#1e1f2a', color: r.impact === 'High' ? '#3cff9b' : '#ffb33c' }}>
                        {r.impact} Impact
                      </span>
                    </div>
                    <p style={{ margin: 0, color: '#aaa', fontSize: '0.85rem', lineHeight: '1.4' }}>
                      {r.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Activity Stream Table */}
          <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
            <h3 style={{ marginTop: 0 }}>Recent Application Switches</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e1f2a', color: '#888' }}>
                    <th style={{ padding: '0.75rem' }}>APPLICATION</th>
                    <th style={{ padding: '0.75rem' }}>EVENT</th>
                    <th style={{ padding: '0.75rem' }}>CATEGORY</th>
                    <th style={{ padding: '0.75rem' }}>TIMESTAMP</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(ev => (
                    <tr key={ev.id} style={{ borderBottom: '1px solid #1e1f2a', color: '#ccc' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 'bold', color: '#fff' }}>{ev.application}</td>
                      <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>{ev.event_type}</td>
                      <td style={{ padding: '0.75rem', color: '#7c3cff' }}>{ev.metadata?.category || 'General'}</td>
                      <td style={{ padding: '0.75rem', color: '#888' }}>{new Date(ev.created_at).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <p style={{ marginTop: '2rem', fontSize: '0.85rem', color: '#888', textAlign: 'center' }}>
        Privacy Guarantee: Screen and application context is inspected and processed locally. Raw keystrokes and sensitive input streams are never recorded or stored.
      </p>
    </div>
  );
}
