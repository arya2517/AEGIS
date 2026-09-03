import React, { useState } from 'react';
import { apiClient } from '../api/client';

export default function CodingPage() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('JavaScript');
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const languages = ['Python', 'JavaScript', 'TypeScript', 'Java', 'C', 'C++', 'Go', 'Rust'];

  const handleAction = async (action) => {
    if (!code) return;
    setIsLoading(true);
    setResponse('');
    try {
      const prompt = `${action} this ${language} code:\n\n${code}`;
      const res = await apiClient.post('/api/v1/chat', { message: prompt });
      setResponse(res.data?.response || res.data?.message || 'Action completed (Mock Response from server)');
    } catch (err) {
      setResponse('Error: Could not complete action. Ensure AI provider is configured or mock response is active.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Coding Assistant</h2>
      <p style={{ color: '#ccc' }}>AEGIS can help you write, debug, explain, and review code in multiple languages.</p>
      
      <div style={{ marginBottom: '2rem' }}>
        {languages.map(lang => (
          <span key={lang} style={{ display: 'inline-block', padding: '0.25rem 0.75rem', margin: '0.25rem 0.5rem 0.25rem 0', backgroundColor: '#1e1f2a', borderRadius: '12px', fontSize: '0.85rem', color: '#3cff9b' }}>
            {lang}
          </span>
        ))}
      </div>

      <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <label style={{ color: '#ccc' }}>Language:</label>
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)} 
            style={{ padding: '0.5rem', backgroundColor: '#08090d', color: 'white', border: '1px solid #1e1f2a', borderRadius: '4px' }}
          >
            {languages.map(lang => <option key={lang} value={lang}>{lang}</option>)}
          </select>
        </div>

        <textarea 
          value={code} 
          onChange={(e) => setCode(e.target.value)}
          style={{ width: '100%', height: '250px', fontFamily: 'monospace', padding: '1rem', backgroundColor: '#08090d', color: '#e0e0e0', border: '1px solid #1e1f2a', borderRadius: '4px', marginBottom: '1.5rem', resize: 'vertical' }}
          placeholder="Paste your code here..."
        />

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button onClick={() => handleAction('Explain')} disabled={isLoading || !code} style={{ backgroundColor: '#7c3cff', color: 'white', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', cursor: (isLoading || !code) ? 'not-allowed' : 'pointer' }}>Explain</button>
          <button onClick={() => handleAction('Debug')} disabled={isLoading || !code} style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', cursor: (isLoading || !code) ? 'not-allowed' : 'pointer' }}>Debug</button>
          <button onClick={() => handleAction('Review')} disabled={isLoading || !code} style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', cursor: (isLoading || !code) ? 'not-allowed' : 'pointer' }}>Review</button>
          <button onClick={() => handleAction('Generate Tests for')} disabled={isLoading || !code} style={{ backgroundColor: '#1e1f2a', color: 'white', padding: '0.5rem 1.5rem', border: 'none', borderRadius: '4px', cursor: (isLoading || !code) ? 'not-allowed' : 'pointer' }}>Generate Tests</button>
        </div>
      </div>

      {response && (
        <div className="card" style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '2rem', borderRadius: '8px', marginTop: '2rem' }}>
          <h3 style={{ marginTop: 0 }}>Response:</h3>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', color: '#3cff9b', backgroundColor: '#08090d', padding: '1rem', borderRadius: '4px', border: '1px solid #1e1f2a' }}>
            {response}
          </pre>
        </div>
      )}
    </div>
  );
}
