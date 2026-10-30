import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-gate-loading">
        <div className="auth-gate-spinner"></div>
        <div className="auth-gate-status">
          <div className="auth-gate-title">AEGIS SECURITY GATE</div>
          <div className="auth-gate-sub">Verifying session token & cryptographic credentials...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
