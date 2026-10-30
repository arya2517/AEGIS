import React, { useState, useEffect } from 'react';
import { listMemories, addMemory, deleteMemory, clearMemories, searchMemories } from '../api/memory.api';

export default function MemoryPage() {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  const [content, setContent] = useState('');
  const [category, setCategory] = useState('other');
  const [importance, setImportance] = useState(0.5);

  const categories = ['preferences', 'projects', 'goals', 'tasks', 'workflows', 'other'];

  const loadMemories = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = filterCategory === 'All' ? await listMemories() : await listMemories(filterCategory);
      setMemories(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load memories');
    } finally {
      setLoading(false);
    }
  }, [filterCategory]);

  useEffect(() => {
    let isMounted = true;
    if (!searchQuery) {
      (async () => {
        try {
          const data = filterCategory === 'All' ? await listMemories() : await listMemories(filterCategory);
          if (isMounted) setMemories(data || []);
        } catch (err) {
          if (isMounted) setError(err.message || 'Failed to load memories');
        } finally {
          if (isMounted) setLoading(false);
        }
      })();
    }
    return () => { isMounted = false; };
  }, [filterCategory, searchQuery]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return loadMemories();
    try {
      setLoading(true);
      setError(null);
      const data = await searchMemories(searchQuery);
      setMemories(data || []);
    } catch (err) {
      setError(err.message || 'Failed to search memories');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      setError(null);
      await addMemory(content, category, parseFloat(importance));
      setContent('');
      setCategory('other');
      setImportance(0.5);
      loadMemories();
    } catch (err) {
      setError(err.message || 'Failed to add memory');
    }
  };

  const handleDelete = async (id) => {
    try {
      setError(null);
      await deleteMemory(id);
      loadMemories();
    } catch (err) {
      setError(err.message || 'Failed to delete memory');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear ALL memories? This action cannot be undone.')) return;
    try {
      setError(null);
      await clearMemories();
      loadMemories();
    } catch (err) {
      setError(err.message || 'Failed to clear memories');
    }
  };

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Memory</h2>
      <p style={{ color: '#ccc' }}>AEGIS can remember important information when you allow it.</p>

      {error && (
        <div style={{ backgroundColor: 'rgba(255, 0, 0, 0.1)', color: '#ff4d4f', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid #ff4d4f' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleAddMemory} style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Add Memory</h3>
        <textarea 
          placeholder="What should AEGIS remember?..." 
          value={content} 
          onChange={(e) => setContent(e.target.value)}
          style={{ width: '100%', minHeight: '80px', backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}
          required
        />
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <select 
            value={category} 
            onChange={(e) => setCategory(e.target.value)}
            style={{ backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.75rem', borderRadius: '4px' }}
          >
            {categories.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
            <span style={{ color: '#888', fontSize: '0.9rem' }}>Importance:</span>
            <input 
              type="range" 
              min="0" max="1" step="0.1" 
              value={importance} 
              onChange={(e) => setImportance(e.target.value)}
              style={{ flex: 1 }}
            />
            <span style={{ color: '#a855f7', fontSize: '0.9rem', width: '30px' }}>{importance}</span>
          </div>
          <button type="submit" style={{ backgroundColor: '#7c3cff', color: '#fff', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            Save Memory
          </button>
        </div>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '400px' }}>
          <input 
            type="text" 
            placeholder="Search memories..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ flex: 1, backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.5rem', borderRadius: '4px' }}
          />
          <button type="submit" style={{ backgroundColor: '#1e1f2a', color: '#ccc', border: '1px solid #7c3cff', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
            Search
          </button>
        </form>
        <button onClick={handleClearAll} style={{ backgroundColor: 'transparent', color: '#ff4d4f', border: '1px solid #ff4d4f', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
          Clear All
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button 
          onClick={() => setFilterCategory('All')}
          style={{ 
            backgroundColor: filterCategory === 'All' ? '#1e1f2a' : 'transparent', 
            color: filterCategory === 'All' ? '#a855f7' : '#888', 
            border: filterCategory === 'All' ? '1px solid #7c3cff' : '1px solid #1e1f2a',
            padding: '0.5rem 1rem', 
            borderRadius: '20px', 
            cursor: 'pointer' 
          }}
        >
          All
        </button>
        {categories.map(c => (
          <button 
            key={c}
            onClick={() => setFilterCategory(c)}
            style={{ 
              backgroundColor: filterCategory === c ? '#1e1f2a' : 'transparent', 
              color: filterCategory === c ? '#a855f7' : '#888', 
              border: filterCategory === c ? '1px solid #7c3cff' : '1px solid #1e1f2a',
              padding: '0.5rem 1rem', 
              borderRadius: '20px', 
              cursor: 'pointer' 
            }}
          >
            {c.charAt(0).toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Loading memories...</div>
      ) : memories.length === 0 ? (
        <div style={{ backgroundColor: '#13141a', border: '1px dashed #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center', color: '#888' }}>
          No memories stored. AEGIS will remember what you allow it to.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {memories.map(memory => (
            <div key={memory.id} style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', position: 'relative' }}>
              <button 
                onClick={() => handleDelete(memory.id)}
                style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'none', border: 'none', color: '#ff4d4f', cursor: 'pointer', fontSize: '1.2rem' }}
                title="Delete"
              >
                ✕
              </button>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.5rem', borderRadius: '10px', backgroundColor: '#1e1f2a', color: '#a855f7' }}>
                  {memory.category}
                </span>
                <span style={{ fontSize: '0.75rem', color: '#888' }}>
                  Imp: {memory.importance}
                </span>
              </div>
              <p style={{ margin: '0 0 1rem 0', color: '#ccc', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                {memory.content}
              </p>
              <small style={{ color: '#666' }}>Created: {memory.createdAt ? new Date(memory.createdAt).toLocaleString() : 'Recent'}</small>
            </div>
          ))}
        </div>
      )}

      <p style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#888', textAlign: 'center' }}>
        Privacy: All memories are user-controlled, viewable, editable, and deletable.
      </p>
    </div>
  );
}
