import { useState, useEffect } from 'react';
import { checkHealth } from '../api/health.api';

export function useConnectionStatus() {
  const [status, setStatus] = useState('checking');
  const [lastChecked, setLastChecked] = useState(null);

  useEffect(() => {
    let mounted = true;
    
    const check = async () => {
      if (mounted) setStatus('checking');
      try {
        await checkHealth();
        if (mounted) {
          setStatus('connected');
          setLastChecked(new Date().toISOString());
        }
      } catch (error) {
        if (mounted) setStatus('disconnected');
      }
    };

    check();
    const interval = setInterval(check, 30000);
    
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return { status, lastChecked };
}
