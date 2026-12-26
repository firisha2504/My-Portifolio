import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import FSLogo from '../components/FSLogo';
import './Login.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setFeedback({ type: 'error', message: 'Please enter your email address.' });
      return;
    }

    if (!EMAIL_RE.test(cleanEmail)) {
      setFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      await API.post('/auth/forgot-password', { email: cleanEmail });
      // Generic privacy-safe feedback: never reveals whether an account exists
      setFeedback({
        type: 'success',
        message: 'If an account matches that email address, we have sent password reset instructions to your inbox.',
      });
      setEmail('');
    } catch (error) {
      if (error.response?.status === 429) {
        setFeedback({
          type: 'error',
          message: 'Too many requests. Please wait a few minutes before trying again.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: 'Unable to process your request right now. Please try again shortly.',
        });
      }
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
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
          </svg>
        </div>

        <div className="adm-auth-header">
          <h1>Forgot Password?</h1>
          <p>No worries. Enter your email address and we'll help you reset your password.</p>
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
            <label htmlFor="forgot-email">Email Address</label>
            <div className="adm-input-wrap">
              <svg className="adm-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <input
                type="email"
                id="forgot-email"
                name="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (feedback.type === 'error') setFeedback({ type: '', message: '' });
                }}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <button type="submit" className="adm-submit-btn" disabled={loading}>
            {loading ? (
              <>
                <span className="adm-spinner" aria-hidden="true" />
                Sending...
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>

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

export default ForgotPassword;
