import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  // Real-time password validation criteria
  const passwordChecks = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      matches: password.length > 0 && password === confirmPassword,
    };
  }, [password, confirmPassword]);

  const isPasswordValid =
    passwordChecks.minLength &&
    passwordChecks.hasUpper &&
    passwordChecks.hasLower &&
    passwordChecks.hasNumber &&
    passwordChecks.matches;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please complete all required fields.');
      return;
    }

    if (!isPasswordValid) {
      setError('Please ensure your password meets all complexity requirements and matches confirmation.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register({
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        confirm_password: confirmPassword,
        display_name: displayName.trim() || username.trim(),
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. The username or email may already be registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card register-card">
        {/* Header / Brand */}
        <div className="auth-header">
          <div className="auth-logo-box">A</div>
          <h2>NEW OPERATOR REGISTRATION</h2>
          <p className="auth-subtitle">Initialize your personalized, isolated AEGIS workspace</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="auth-alert error">
            <span className="auth-alert-icon">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="displayName">Display Name</label>
              <input
                id="displayName"
                type="text"
                placeholder="e.g. Arya Solanki"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={loading}
                className="auth-input"
              />
            </div>
            <div className="form-group flex-1">
              <label htmlFor="regUsername">Username *</label>
              <input
                id="regUsername"
                type="text"
                autoComplete="username"
                placeholder="e.g. aryas"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                required
                className="auth-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="regEmail">Email Address *</label>
            <input
              id="regEmail"
              type="email"
              autoComplete="email"
              placeholder="e.g. operator@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
              className="auth-input"
            />
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <div className="password-label-row">
                <label htmlFor="regPassword">Password *</label>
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
                id="regPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
                className="auth-input"
              />
            </div>

            <div className="form-group flex-1">
              <label htmlFor="confirmPassword">Confirm Password *</label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                required
                className="auth-input"
              />
            </div>
          </div>

          {/* Password Complexity Checklist */}
          <div className="password-checklist">
            <div className="checklist-title">Password Security Requirements:</div>
            <div className="checklist-grid">
              <div className={`check-item ${passwordChecks.minLength ? 'valid' : ''}`}>
                <span className="check-bullet">{passwordChecks.minLength ? '✓' : '○'}</span>
                <span>At least 8 characters</span>
              </div>
              <div className={`check-item ${passwordChecks.hasUpper ? 'valid' : ''}`}>
                <span className="check-bullet">{passwordChecks.hasUpper ? '✓' : '○'}</span>
                <span>At least 1 uppercase letter</span>
              </div>
              <div className={`check-item ${passwordChecks.hasLower ? 'valid' : ''}`}>
                <span className="check-bullet">{passwordChecks.hasLower ? '✓' : '○'}</span>
                <span>At least 1 lowercase letter</span>
              </div>
              <div className={`check-item ${passwordChecks.hasNumber ? 'valid' : ''}`}>
                <span className="check-bullet">{passwordChecks.hasNumber ? '✓' : '○'}</span>
                <span>At least 1 number</span>
              </div>
              <div className={`check-item ${passwordChecks.matches ? 'valid' : ''}`}>
                <span className="check-bullet">{passwordChecks.matches ? '✓' : '○'}</span>
                <span>Passwords match</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !username.trim() || !email.trim() || !isPasswordValid}
          >
            {loading ? (
              <span className="btn-spinner-content">
                <span className="inline-spinner"></span>
                <span>Initializing Cryptographic Profile...</span>
              </span>
            ) : (
              'Create Account & Access AEGIS'
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="auth-footer">
          <span>Already registered on this node? </span>
          <Link to="/login" className="auth-accent-link">
            Log in to your workspace →
          </Link>
        </div>
      </div>
    </div>
  );
}
