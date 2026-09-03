import React from 'react';
import { useConnectionStatus } from '../../hooks/useConnectionStatus';

export default function ConnectionStatus() {
  const { status } = useConnectionStatus();
  
  const statusColors = {
    connected: '#3cff9b',
    disconnected: '#ff3c3c',
    checking: '#f5a623'
  };

  const statusTexts = {
    connected: 'Connected',
    disconnected: 'Disconnected',
    checking: 'Checking...'
  };

  return (
    <div className="connection-status">
      <span className="status-dot" style={{ backgroundColor: statusColors[status] }}></span>
      <span className="status-text">{statusTexts[status]}</span>
    </div>
  );
}
