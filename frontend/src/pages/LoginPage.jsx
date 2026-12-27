import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const googleErrors = {
    not_configured: 'Google Sign-In is not configured on this AEGIS server yet.',
    cancelled: 'Google Sign-In was cancelled.',
    state_mismatch: 'Google Sign-In could not be verified. Please try again.',
    account_inactive: 'This AEGIS account is inactive. Contact your administrator.',
    failed: 'Google Sign-In failed. Please try again.'
  };
  const [error, setError] = useState(() => googleErrors[new URLSearchParams(location.search).get('google_error')] || null);
  const [showRecoveryInfo, setShowRecoveryInfo] = useState(false);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (user) {
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    }
  }, [user, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please provide your username or email address and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login({
        username: identifier.trim(),
        password,
        remember_me: rememberMe,
      });
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        {/* Header / Brand */}
        <div className="auth-header">
          <div className="auth-logo-box">A</div>
          <h2>AEGIS ACCESS GATEWAY</h2>
          <p className="auth-subtitle">Personal AI Assistant — Secure Operator Authentication</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="auth-alert error">
            <span className="auth-alert-icon">⚠</span>
            <span>{error}</span>
          </div>
        )}

        <a className="google-signin-btn" href="/api/v1/auth/google">
          <span className="google-mark" aria-hidden="true">G</span>
          <span>Continue with Google</span>
        </a>

        <div className="auth-divider"><span>or sign in with email</span></div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="identifier">Username or Email</label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              placeholder="e.g. operator or user@aegis.local"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={loading}
              required
              className="auth-input"
            />
          </div>

          <div className="form-group">
            <div className="password-label-row">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '👁 Hide' : '👁‍🗨 Show'}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your security passkey"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
              className="auth-input"
            />
          </div>

          <div className="auth-options-row">
            <label className="checkbox-container">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={loading}
              />
              <span className="checkmark"></span>
              <span className="checkbox-text">Remember session (30 days)</span>
            </label>

            <button
              type="button"
              className="auth-link-btn"
              onClick={() => setShowRecoveryInfo(!showRecoveryInfo)}
            >
              Forgot passkey?
            </button>
          </div>

          {/* Recovery helper modal / fold */}
          {showRecoveryInfo && (
            <div className="auth-recovery-box">
              <div className="recovery-title">Local Machine Account Recovery</div>
              <p>
                AEGIS operates strictly on local or authorized infrastructure with zero external data telemetry.
                To reset an operator passkey from this terminal, run:
              </p>
              <code>node scripts/reset-password.js &lt;username&gt;</code>
              <p className="recovery-note">
                Or contact the AEGIS workstation administrator to re-issue credentials.
              </p>
            </div>
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !identifier.trim() || !password}
          >
            {loading ? (
              <span className="btn-spinner-content">
                <span className="inline-spinner"></span>
                <span>Authenticating Neural Key...</span>
              </span>
            ) : (
              'Authenticate & Access System'
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="auth-footer">
          <span>New workstation operator? </span>
          <Link to="/register" className="auth-accent-link">
            Initialize New Account →
          </Link>
        </div>
      </div>
    </div>
  );
}
