import React, { useState, useEffect } from 'react';
import { listTasks, createTask, completeTask, deleteTask } from '../api/tasks.api';

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  const loadTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listTasks();
      // Ensure we always have an array
      setTasks(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await listTasks();
        if (isMounted) setTasks(data || []);
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load tasks');
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      setError(null);
      await createTask(title, description, priority);
      setTitle('');
      setDescription('');
      setPriority('medium');
      loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to create task');
    }
  };

  const handleComplete = async (id) => {
    try {
      setError(null);
      await completeTask(id);
      loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to complete task');
    }
  };

  const handleDelete = async (id) => {
    try {
      setError(null);
      await deleteTask(id);
      loadTasks();
    } catch (err) {
      setError(err.message || 'Failed to delete task');
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'Pending') return task.status !== 'completed';
    if (filter === 'Completed') return task.status === 'completed';
    return true;
  });

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <h2>Tasks</h2>
      <p style={{ color: '#ccc' }}>AEGIS can help manage and organize your tasks.</p>

      {error && (
        <div style={{ backgroundColor: 'rgba(255, 0, 0, 0.1)', color: '#ff4d4f', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid #ff4d4f' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleCreateTask} style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Add Task</h3>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <input 
            type="text" 
            placeholder="Task title..." 
            value={title} 
            onChange={(e) => setTitle(e.target.value)} 
            style={{ flex: 1, backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.75rem', borderRadius: '4px' }}
            required
          />
          <select 
            value={priority} 
            onChange={(e) => setPriority(e.target.value)}
            style={{ backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.75rem', borderRadius: '4px' }}
          >
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
        </div>
        <textarea 
          placeholder="Task description (optional)..." 
          value={description} 
          onChange={(e) => setDescription(e.target.value)}
          style={{ width: '100%', minHeight: '80px', backgroundColor: '#08090d', color: '#fff', border: '1px solid #1e1f2a', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem' }}
        />
        <button type="submit" style={{ backgroundColor: '#7c3cff', color: '#fff', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
          Add Task
        </button>
      </form>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
        {['All', 'Pending', 'Completed'].map(f => (
          <button 
            key={f}
            onClick={() => setFilter(f)}
            style={{ 
              backgroundColor: filter === f ? '#1e1f2a' : 'transparent', 
              color: filter === f ? '#a855f7' : '#888', 
              border: filter === f ? '1px solid #7c3cff' : '1px solid #1e1f2a',
              padding: '0.5rem 1rem', 
              borderRadius: '20px', 
              cursor: 'pointer' 
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Loading tasks...</div>
      ) : filteredTasks.length === 0 ? (
        <div style={{ backgroundColor: '#13141a', border: '1px dashed #1e1f2a', padding: '3rem', borderRadius: '8px', textAlign: 'center', color: '#888' }}>
          No tasks yet. Create one above!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredTasks.map(task => (
            <div key={task.id} style={{ backgroundColor: '#13141a', border: '1px solid #1e1f2a', padding: '1.5rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {task.title}
                  <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.5rem', borderRadius: '10px', backgroundColor: '#1e1f2a', color: task.priority === 'high' ? '#ff4d4f' : task.priority === 'low' ? '#888' : '#3cff9b' }}>
                    {task.priority || 'medium'}
                  </span>
                  <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.5rem', borderRadius: '10px', backgroundColor: task.status === 'completed' ? 'rgba(60, 255, 155, 0.1)' : 'rgba(124, 60, 255, 0.1)', color: task.status === 'completed' ? '#3cff9b' : '#a855f7' }}>
                    {task.status || 'pending'}
                  </span>
                </h4>
                {task.description && <p style={{ margin: '0 0 0.5rem 0', color: '#ccc', fontSize: '0.9rem' }}>{task.description}</p>}
                <small style={{ color: '#666' }}>Created: {task.createdAt ? new Date(task.createdAt).toLocaleString() : 'Recently'}</small>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {task.status !== 'completed' && (
                  <button onClick={() => handleComplete(task.id)} style={{ backgroundColor: 'transparent', color: '#3cff9b', border: '1px solid #3cff9b', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }} title="Complete">
                    ✓
                  </button>
                )}
                <button onClick={() => handleDelete(task.id)} style={{ backgroundColor: 'transparent', color: '#ff4d4f', border: '1px solid #ff4d4f', padding: '0.5rem', borderRadius: '4px', cursor: 'pointer' }} title="Delete">
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
