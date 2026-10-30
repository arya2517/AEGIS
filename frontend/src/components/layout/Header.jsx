import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConnectionStatus from '../common/ConnectionStatus';
import { useAuth } from '../../hooks/useAuth';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="app-header">
      <Link to="/" className="logo-container" style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="logo-square">A</div>
        <div className="logo-text">
          <h1>AEGIS</h1>
          <span className="subtitle">Personal AI Assistant</span>
        </div>
      </Link>

      <div className="header-right-actions">
        <ConnectionStatus />

        {user ? (
          <div className="header-user-badge">
            <Link to="/account" className="header-user-info" title="Manage Profile & Security">
              <div className="header-user-avatar">
                {(user.display_name || user.username || 'U')[0].toUpperCase()}
              </div>
              <div className="header-user-meta">
                <span className="header-user-name">{user.display_name || user.username}</span>
                <span className="header-user-role">{user.role}</span>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              className="header-logout-btn"
              title="Terminate Session"
              aria-label="Logout"
            >
              ⏻
            </button>
          </div>
        ) : (
          <div className="header-auth-actions">
            <Link to="/login" className="btn-header-login">
              Sign In
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
