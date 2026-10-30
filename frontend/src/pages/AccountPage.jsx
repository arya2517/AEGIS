import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import StatusBadge from '../components/common/StatusBadge';

export default function AccountPage() {
  const { user, logout, updateProfile, changePassword } = useAuth();
  const navigate = useNavigate();

  // Profile edit state
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  // Password validation
  const newPasswordChecks = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      matches: newPassword.length > 0 && newPassword === confirmNewPassword,
    };
  }, [newPassword, confirmNewPassword]);

  const isNewPasswordValid =
    newPasswordChecks.minLength &&
    newPasswordChecks.hasUpper &&
    newPasswordChecks.hasLower &&
    newPasswordChecks.hasNumber &&
    newPasswordChecks.matches;

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);
    setProfileError(null);

    try {
      await updateProfile({
        display_name: displayName.trim(),
        email: email.trim().toLowerCase(),
      });
      setProfileMessage('Operator profile details updated successfully.');
      setTimeout(() => setProfileMessage(null), 4000);
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !isNewPasswordValid) {
      setPasswordError('Please provide your current password and ensure the new password satisfies all criteria.');
      return;
    }

    setPasswordSaving(true);
    setPasswordMessage(null);
    setPasswordError(null);

    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmNewPassword,
      });
      setPasswordMessage('Passkey successfully rotated. New key is active.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setPasswordMessage(null), 5000);
    } catch (err) {
      setPasswordError(err.message || 'Passkey rotation failed. Verify your current password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="account-page">
      <div className="page-header-row">
        <div>
          <h2>Operator Profile & Security</h2>
          <p className="text-dimmed">Manage your authentication credentials, session policy, and profile data.</p>
        </div>
        <button onClick={handleLogout} className="btn-logout-danger">
          <span className="logout-icon">⏻</span> Terminate Session (Logout)
        </button>
      </div>

      <div className="account-grid">
        {/* Left Column: Profile Card & Session Telemetry */}
        <div className="account-col">
          {/* Identity Card */}
          <div className="settings-section">
            <h3>Operator Identity</h3>
            <div className="settings-card">
              <div className="operator-badge-row">
                <div className="operator-avatar-lg">
                  {(user?.display_name || user?.username || 'U')[0].toUpperCase()}
                </div>
                <div className="operator-info">
                  <div className="operator-title">{user?.display_name || user?.username}</div>
                  <div className="operator-sub">@{user?.username}</div>
                  <div className="operator-role-tag">
                    <StatusBadge
                      label={user?.role === 'admin' ? '🛡 SYSTEM ADMIN' : '👤 OPERATOR'}
                      variant={user?.role === 'admin' ? 'available' : 'default'}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-row">
                <span>Account ID</span>
                <code className="text-dimmed" style={{ fontSize: '0.8rem' }}>{user?.id}</code>
              </div>

              <div className="settings-row">
                <span>Primary Email</span>
                <span className="text-dimmed">{user?.email}</span>
              </div>

              <div className="settings-row">
                <span>Registered On</span>
                <span className="text-dimmed">
                  {user?.created_at ? new Date(user.created_at).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Session Security Telemetry */}
          <div className="settings-section">
            <h3>Active Session Policy</h3>
            <div className="settings-card">
              <div className="settings-row">
                <span>Transport Encryption</span>
                <StatusBadge label="HttpOnly Cookie" variant="available" />
              </div>
              <div className="settings-row">
                <span>Cookie SameSite</span>
                <span className="text-dimmed">SameSite=Lax (Cross-Site Isolation)</span>
              </div>
              <div className="settings-row">
                <span>CSRF Defense</span>
                <StatusBadge label="Origin Verification" variant="available" />
              </div>
              <div className="settings-row">
                <span>Entropy</span>
                <span className="text-dimmed">256-bit Cryptographic Salt (Scrypt)</span>
              </div>
              <div className="settings-row">
                <span>Session Storage</span>
                <span className="text-dimmed">Server-Side SQLite <code>sessions</code></span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Edit Profile & Password Rotation */}
        <div className="account-col">
          {/* Edit Profile Form */}
          <div className="settings-section">
            <h3>Update Profile Information</h3>
            <div className="settings-card">
              {profileMessage && (
                <div className="auth-alert success" style={{ marginBottom: '1rem' }}>
                  ✓ {profileMessage}
                </div>
              )}
              {profileError && (
                <div className="auth-alert error" style={{ marginBottom: '1rem' }}>
                  ⚠ {profileError}
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="account-form">
                <div className="form-group">
                  <label htmlFor="accDisplayName">Display Name</label>
                  <input
                    id="accDisplayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={profileSaving}
                    className="auth-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="accEmail">Email Address</label>
                  <input
                    id="accEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={profileSaving}
                    required
                    className="auth-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="accUsername">Username (Immutable)</label>
                  <input
                    id="accUsername"
                    type="text"
                    value={user?.username || ''}
                    disabled
                    className="auth-input input-disabled"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-action"
                  disabled={profileSaving}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {profileSaving ? 'Saving Changes...' : 'Save Profile Changes'}
                </button>
              </form>
            </div>
          </div>

          {/* Change Password Form */}
          <div className="settings-section">
            <h3>Rotate Passkey (Change Password)</h3>
            <div className="settings-card">
              {passwordMessage && (
                <div className="auth-alert success" style={{ marginBottom: '1rem' }}>
                  ✓ {passwordMessage}
                </div>
              )}
              {passwordError && (
                <div className="auth-alert error" style={{ marginBottom: '1rem' }}>
                  ⚠ {passwordError}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="account-form">
                <div className="form-group">
                  <label htmlFor="currentPass">Current Password</label>
                  <input
                    id="currentPass"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Verify current passkey"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    disabled={passwordSaving}
                    required
                    className="auth-input"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group flex-1">
                    <div className="password-label-row">
                      <label htmlFor="newPass">New Password</label>
                      <button
                        type="button"
                        className="btn-toggle-password"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                      >
                        {showPassword ? '👁 Hide' : '👁‍🗨 Show'}
                      </button>
                    </div>
                    <input
                      id="newPass"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min 8 chars, 1 upper, 1 lower, 1 num"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={passwordSaving}
                      required
                      className="auth-input"
                    />
                  </div>

                  <div className="form-group flex-1">
                    <label htmlFor="confirmNewPass">Confirm New Password</label>
                    <input
                      id="confirmNewPass"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter new passkey"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      disabled={passwordSaving}
                      required
                      className="auth-input"
                    />
                  </div>
                </div>

                {newPassword.length > 0 && (
                  <div className="password-checklist" style={{ marginTop: '0.25rem', marginBottom: '1rem' }}>
                    <div className="checklist-grid">
                      <div className={`check-item ${newPasswordChecks.minLength ? 'valid' : ''}`}>
                        <span className="check-bullet">{newPasswordChecks.minLength ? '✓' : '○'}</span>
                        <span>Min 8 characters</span>
                      </div>
                      <div className={`check-item ${newPasswordChecks.hasUpper ? 'valid' : ''}`}>
                        <span className="check-bullet">{newPasswordChecks.hasUpper ? '✓' : '○'}</span>
                        <span>1 uppercase</span>
                      </div>
                      <div className={`check-item ${newPasswordChecks.hasLower ? 'valid' : ''}`}>
                        <span className="check-bullet">{newPasswordChecks.hasLower ? '✓' : '○'}</span>
                        <span>1 lowercase</span>
                      </div>
                      <div className={`check-item ${newPasswordChecks.hasNumber ? 'valid' : ''}`}>
                        <span className="check-bullet">{newPasswordChecks.hasNumber ? '✓' : '○'}</span>
                        <span>1 number</span>
                      </div>
                      <div className={`check-item ${newPasswordChecks.matches ? 'valid' : ''}`}>
                        <span className="check-bullet">{newPasswordChecks.matches ? '✓' : '○'}</span>
                        <span>Passwords match</span>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-action"
                  disabled={passwordSaving || !currentPassword || !isNewPasswordValid}
                  style={{ alignSelf: 'flex-start' }}
                >
                  {passwordSaving ? 'Rotating Passkey...' : 'Rotate Passkey'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
