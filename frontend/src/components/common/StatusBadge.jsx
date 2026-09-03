import React from 'react';

export default function StatusBadge({ label, variant = 'available' }) {
  return (
    <span className={`status-badge status-${variant}`}>
      {label}
    </span>
  );
}
