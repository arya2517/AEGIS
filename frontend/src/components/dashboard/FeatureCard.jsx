import React from 'react';
import StatusBadge from '../common/StatusBadge';

export default function FeatureCard({ icon, title, description, status = 'available', onClick }) {
  const isAvailable = status === 'available';
  
  return (
    <div className={`feature-card ${!isAvailable ? 'disabled' : ''}`} onClick={isAvailable ? onClick : undefined}>
      <div className="feature-icon">{icon}</div>
      <div className="feature-content">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      {!isAvailable && <div className="feature-badge"><StatusBadge label="Coming Soon" variant="coming-soon" /></div>}
    </div>
  );
}
