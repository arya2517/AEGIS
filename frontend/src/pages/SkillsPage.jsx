import React, { useState, useEffect } from 'react';
import { listSkills, executeSkill } from '../api/skills.api';

export default function SkillsPage() {
  const [skills, setSkills] = useState([]);
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const data = await listSkills();
        setSkills(data || []);
      } catch (err) {
        console.error('Error fetching skills:', err);
        // Fallback for mock frontend without backend connection
        setSkills([
          { name: 'calculator', description: 'Evaluates mathematical expressions', category: 'Math' },
          { name: 'system_info', description: 'Returns system information', category: 'System' },
          { name: 'time', description: 'Returns current time', category: 'Utility' }
        ]);
      }
    };
    fetchSkills();
  }, []);

  const handleRun = async (skillName) => {
    setResult(null);
    setError(null);
    setLoading(true);
    try {
      const params = skillName === 'calculator' ? { expression: expr } : {};
      const res = await executeSkill(skillName, params);
      setResult(JSON.stringify(res, null, 2));
    } catch (err) {
      if (!expr && skillName === 'calculator') {
        setError('Mock Calculator: Please enter an expression (e.g. 2 + 2)');
      } else {
        setError(err.message || 'Error executing skill');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Skills & Tools</h2>
      <p style={{ color: '#ccc', marginBottom: '2rem' }}>Available AI skills and tool integrations.</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {skills.map(skill => {
          const isCalc = skill.name === 'calculator';
          const canRun = isCalc || skill.name === 'system_info' || skill.name === 'time';
          return (
            <div key={skill.name} className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, color: '#fff' }}>{skill.name}</h4>
                <span style={{ fontSize: '0.75rem', backgroundColor: '#1e1f2a', color: '#a855f7', padding: '0.2rem 0.5rem', borderRadius: '12px' }}>
                  {skill.category || 'Tool'}
                </span>
              </div>
              <p style={{ fontSize: '0.9rem', color: '#888', flexGrow: 1, margin: '0 0 1.5rem 0' }}>{skill.description}</p>
              
              {isCalc && (
                <input 
                  type="text" 
                  placeholder="Enter expression (e.g., 2 + 2)" 
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  style={{ width: '100%', padding: '0.75rem', marginBottom: '1rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px', boxSizing: 'border-box' }}
                />
              )}

              {canRun && (
                <button 
                  onClick={() => handleRun(skill.name)}
                  disabled={loading}
                  style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1rem', border: 'none', borderRadius: '4px', cursor: loading ? 'not-allowed' : 'pointer', width: '100%' }}
                >
                  {loading ? 'Running...' : 'Run'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {(result || error) && (
        <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', marginTop: '2rem' }}>
          <h3 style={{ margin: '0 0 1rem 0' }}>Execution Output:</h3>
          {error && <div style={{ color: '#ff3c3c', backgroundColor: 'rgba(255, 60, 60, 0.1)', padding: '1rem', borderRadius: '4px', border: '1px solid rgba(255, 60, 60, 0.3)' }}>{error}</div>}
          {result && (
            <pre style={{ backgroundColor: '#08090d', padding: '1rem', borderRadius: '4px', overflowX: 'auto', color: '#3cff9b', margin: 0, border: '1px solid #1e1f2a' }}>
              {result}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
