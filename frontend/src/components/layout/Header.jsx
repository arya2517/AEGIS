import React from 'react';
import ConnectionStatus from '../common/ConnectionStatus';

export default function Header() {
  return (
    <header className="app-header">
      <div className="logo-container">
        <div className="logo-square">A</div>
        <div className="logo-text">
          <h1>AEGIS</h1>
          <span className="subtitle">Personal AI Assistant</span>
        </div>
      </div>
      <ConnectionStatus />
    </header>
  );
}
