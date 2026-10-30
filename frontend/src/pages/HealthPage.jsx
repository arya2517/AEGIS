import React, { useState, useEffect } from 'react';
import { getHealthSummary, getHealthRecords, addHealthRecord, syncHealthSource, getHealthInsights } from '../api/healthData.api';

export default function HealthPage() {
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncingSource, setSyncingSource] = useState(null);
  const [notification, setNotification] = useState(null);

  // Form states for manual logging
  const [showLogModal, setShowLogModal] = useState(false);
  const [logType, setLogType] = useState('steps');
  const [logValue, setLogValue] = useState('');

  const loadData = async () => {
    try {
      const [sumData, recData, insData] = await Promise.all([
        getHealthSummary().catch(() => null),
        getHealthRecords(null, 10).catch(() => []),
        getHealthInsights().catch(() => [])
      ]);
      setSummary(sumData);
      setRecords(recData || []);
      setInsights(insData || []);
    } catch (err) {
      console.error('Failed to load health data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [sumData, recData, insData] = await Promise.all([
          getHealthSummary().catch(() => null),
          getHealthRecords(null, 10).catch(() => []),
          getHealthInsights().catch(() => [])
        ]);
        if (isMounted) {
          setSummary(sumData);
          setRecords(recData || []);
          setInsights(insData || []);
        }
      } catch (err) {
        console.error('Failed to load health data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleSync = async (sourceName) => {
    setSyncingSource(sourceName);
    try {
      await syncHealthSource(sourceName);
      setNotification(`Synchronized data from ${sourceName}`);
      await loadData();
    } catch (err) {
      setNotification(`Sync error: ${err.message}`);
    } finally {
      setSyncingSource(null);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!logValue) return;

    try {
      let parsedValue = {};
      if (logType === 'steps') parsedValue = { count: parseInt(logValue, 10), goal: 10000 };
      else if (logType === 'sleep') parsedValue = { hours: parseFloat(logValue), score: 85 };
      else if (logType === 'heart_rate') parsedValue = { resting_bpm: parseInt(logValue, 10) };
      else if (logType === 'hydration') parsedValue = { glasses: parseInt(logValue, 10), goal: 8 };

      await addHealthRecord({
        source: 'Manual Entry',
        record_type: logType,
        value: parsedValue
      });

      setShowLogModal(false);
      setLogValue('');
      setNotification(`Logged ${logType} successfully`);
      await loadData();
    } catch (err) {
      setNotification(`Failed to save record: ${err.message}`);
    }
  };

  const metrics = summary?.metrics;
  const stepsCount = metrics?.steps?.count || 0;
  const stepsPercent = Math.min(100, Math.round((stepsCount / 10000) * 100));

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Health & Wellness</h2>
          <p style={{ color: '#ccc', margin: '0.5rem 0 0 0' }}>
            Privacy-first health telemetry aggregation, sleep analysis, and AI-driven lifestyle insights.
          </p>
        </div>
        <button
          onClick={() => setShowLogModal(true)}
          style={{
            backgroundColor: '#7c3cff',
            color: 'white',
            padding: '0.6rem 1.5rem',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          + Log Metric
        </button>
      </div>

      {notification && (
        <div style={{ backgroundColor: '#18241d', color: '#3cff9b', padding: '0.75rem 1.25rem', borderRadius: '4px', border: '1px solid #235836', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
          {notification}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>Loading telemetry...</div>
      ) : (
        <>
          {/* KPI Dashboard */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            {/* Steps Card */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: '0.85rem' }}>
                <span>DAILY STEPS</span>
                <span>🚶</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#3cff9b', margin: '0.5rem 0' }}>
                {stepsCount.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa', marginBottom: '0.5rem' }}>Goal: 10,000 steps ({stepsPercent}%)</div>
              <div style={{ width: '100%', height: '6px', backgroundColor: '#1e1f2a', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${stepsPercent}%`, height: '100%', backgroundColor: '#3cff9b' }} />
              </div>
            </div>

            {/* Sleep Card */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: '0.85rem' }}>
                <span>SLEEP DURATION</span>
                <span>🌙</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#a855f7', margin: '0.5rem 0' }}>
                {metrics?.sleep?.hours || 0} hrs
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>
                Score: <strong style={{ color: '#fff' }}>{metrics?.sleep?.score || 85}/100</strong> (Good)
              </div>
            </div>

            {/* Heart Rate Card */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: '0.85rem' }}>
                <span>HEART RATE</span>
                <span>❤️</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#ff5c5c', margin: '0.5rem 0' }}>
                {metrics?.heartRate?.resting_bpm || 64} <span style={{ fontSize: '1rem', fontWeight: 'normal' }}>BPM</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>Resting Heart Rate</div>
            </div>

            {/* Hydration Card */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.25rem', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#888', fontSize: '0.85rem' }}>
                <span>HYDRATION</span>
                <span>💧</span>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: '#3ca8ff', margin: '0.5rem 0' }}>
                {metrics?.hydration?.glasses || 6} / 8 <span style={{ fontSize: '1rem', fontWeight: 'normal' }}>glasses</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#aaa' }}>Daily intake goal</div>
            </div>
          </div>

          {/* Sources and AI Insights */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            {/* Connected Data Sources */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ marginTop: 0 }}>Telemetry Sources</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {(summary?.sources || []).map(src => (
                  <div key={src.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#08090d', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid #1e1f2a' }}>
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>{src.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#888' }}>
                        {src.lastSync ? `Last synced: ${src.lastSync}` : 'Never synced'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleSync(src.name)}
                      disabled={syncingSource === src.name}
                      style={{
                        backgroundColor: '#1e1f2a',
                        color: syncingSource === src.name ? '#888' : '#3cff9b',
                        border: '1px solid #2e2f3d',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '4px',
                        cursor: syncingSource === src.name ? 'not-allowed' : 'pointer',
                        fontSize: '0.8rem'
                      }}
                    >
                      {syncingSource === src.name ? 'Syncing...' : 'Sync Now'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Wellness Insights */}
            <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
              <h3 style={{ marginTop: 0, color: '#a855f7' }}>AI Wellness Insights</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {insights.map(item => (
                  <div key={item.id} style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '6px', borderLeft: '3px solid #a855f7' }}>
                    <div style={{ fontWeight: 'bold', color: '#fff', fontSize: '0.95rem', marginBottom: '0.25rem' }}>{item.title}</div>
                    <p style={{ margin: '0 0 0.5rem 0', color: '#ccc', fontSize: '0.85rem', lineHeight: '1.4' }}>{item.insight}</p>
                    <div style={{ fontSize: '0.8rem', color: '#3cff9b', backgroundColor: '#102018', padding: '0.4rem 0.6rem', borderRadius: '4px' }}>
                      💡 <strong>Tip:</strong> {item.recommendation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Records Log */}
          <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px' }}>
            <h3 style={{ marginTop: 0 }}>Recent Health Telemetry Log</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e1f2a', color: '#888' }}>
                    <th style={{ padding: '0.75rem' }}>TYPE</th>
                    <th style={{ padding: '0.75rem' }}>SOURCE</th>
                    <th style={{ padding: '0.75rem' }}>VALUE</th>
                    <th style={{ padding: '0.75rem' }}>TIMESTAMP</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #1e1f2a', color: '#ccc' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 'bold', textTransform: 'capitalize' }}>{r.record_type}</td>
                      <td style={{ padding: '0.75rem' }}>{r.source}</td>
                      <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#3cff9b' }}>
                        {typeof r.value === 'object' ? JSON.stringify(r.value) : r.value}
                      </td>
                      <td style={{ padding: '0.75rem', color: '#888' }}>{new Date(r.recorded_at).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Manual Entry Modal */}
      {showLogModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#13141a', border: '1px solid #2e2f3d', padding: '2rem', borderRadius: '8px', width: '90%', maxWidth: '420px' }}>
            <h3 style={{ marginTop: 0 }}>Log Health Metric</h3>
            <form onSubmit={handleAddLog}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#aaa', fontSize: '0.85rem' }}>Metric Type:</label>
                <select
                  value={logType}
                  onChange={(e) => setLogType(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', borderRadius: '4px' }}
                >
                  <option value="steps">Steps (Count)</option>
                  <option value="sleep">Sleep (Hours)</option>
                  <option value="heart_rate">Heart Rate (BPM)</option>
                  <option value="hydration">Hydration (Glasses)</option>
                </select>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#aaa', fontSize: '0.85rem' }}>Value:</label>
                <input
                  type="number"
                  step="any"
                  placeholder={logType === 'sleep' ? 'e.g. 7.5' : logType === 'steps' ? 'e.g. 8500' : 'e.g. 72'}
                  value={logValue}
                  onChange={(e) => setLogValue(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', borderRadius: '4px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: '#7c3cff', color: '#fff', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div style={{ marginTop: '2.5rem', fontSize: '0.85rem', color: '#888', backgroundColor: '#13141a', padding: '1.25rem', borderRadius: '8px', border: '1px solid #1e1f2a' }}>
        <p style={{ marginTop: 0 }}><strong>Privacy Notice:</strong> Health data is stored locally in SQLite with column-level encapsulation and permission gating. Raw data is never broadcast to external AI services without explicit authorization.</p>
        <p style={{ marginBottom: 0 }}><strong>Disclaimer:</strong> AEGIS provides lifestyle wellness analytics and habit coaching only. It does not provide medical diagnosis or replace licensed physicians.</p>
      </div>
    </div>
  );
}
