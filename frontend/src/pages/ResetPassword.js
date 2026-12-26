import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import API from '../utils/api';
import FSLogo from '../components/FSLogo';
import './Login.css';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [formData, setFormData] = useState({ password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password.length < 6) {
      setFeedback({ type: 'error', message: 'Password must be at least 6 characters long.' });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match. Please try again.' });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      await API.post('/auth/reset-password', { token, password: formData.password });
      setFeedback({
        type: 'success',
        message: 'Your password has been reset successfully. Redirecting to login...',
      });
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || 'Failed to reset password. The link may have expired.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-page">
      <div className="adm-login-bg" aria-hidden="true" />

      <main className="adm-auth-card">
        <div className="adm-auth-brand">
          <FSLogo size={36} />
          <span>Firomsa<span className="adm-cyan"> Abdi</span></span>
        </div>

        <div className="adm-auth-icon-badge" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        {!token ? (
          <>
            <div className="adm-auth-header">
              <h1>Invalid Reset Link</h1>
              <p>This password reset link is invalid or has expired. Please request a new link.</p>
            </div>
            <Link to="/forgot-password" className="adm-submit-btn" style={{ textDecoration: 'none' }}>
              Request New Link
            </Link>
          </>
        ) : (
          <>
            <div className="adm-auth-header">
              <h1>Reset Password</h1>
              <p>Choose a new secure password for your administrator account.</p>
            </div>

            {feedback.message && (
              <div
                className={`adm-alert ${feedback.type === 'success' ? 'adm-alert-success' : 'adm-alert-error'}`}
                role={feedback.type === 'error' ? 'alert' : 'status'}
              >
                {feedback.message}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="adm-field">
                <label htmlFor="new-password">New Password</label>
                <div className="adm-input-wrap">
                  <svg className="adm-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="new-password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="adm-toggle-pw"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="confirm-password">Confirm Password</label>
                <div className="adm-input-wrap">
                  <svg className="adm-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="confirm-password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="adm-submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <span className="adm-spinner" aria-hidden="true" />
                    Resetting...
                  </>
                ) : (
                  'Reset Password'
                )}
              </button>
            </form>
          </>
        )}

        <div className="adm-auth-footer">
          <Link to="/login" className="adm-back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            <span>Back to Login</span>
          </Link>
        </div>
      </main>
    </div>
  );
};

export default ResetPassword;
