import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import API from '../utils/api';
import FSLogo from '../components/FSLogo';
import './Login.css';

function hasValidSession() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return false;
    }
    return true;
  } catch (_) {
    return false;
  }
}

const Login = () => {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sessionExpired = searchParams.get('expired') === '1';

  // Redirect authenticated admins straight to the dashboard
  useEffect(() => {
    if (hasValidSession()) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleChange = (e) => {
    setErrorMsg('');
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username.trim() || !formData.password) {
      setErrorMsg('Please enter both your username and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const { data } = await API.post('/auth/login', {
        username: formData.username.trim(),
        password: formData.password,
      });
      // Never store password in localStorage — only JWT & public user profile metadata
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      // Generic message avoids revealing whether an account exists
      setErrorMsg(
        err.response?.status === 429
          ? 'Too many login attempts. Please wait a few minutes and try again.'
          : 'Invalid credentials. Please verify your username and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-page">
      <div className="adm-login-bg" aria-hidden="true" />

      <div className="adm-login-shell">
        {/* Left Brand Panel (Desktop) */}
        <aside className="adm-login-brand">
          <div className="adm-brand-top">
            <FSLogo size={42} />
            <div>
              <span className="adm-brand-name">Firomsa<span className="adm-cyan"> Abdi</span></span>
              <span className="adm-brand-sub">Portfolio Administration</span>
            </div>
          </div>

          <div className="adm-brand-copy">
            <h1>Manage your portfolio with clarity and control.</h1>
            <p>
              Publish case studies, manage software projects, GitHub integration, testimonials, services, availability, resume PDF, and real engagement metrics.
            </p>
          </div>

          <ul className="adm-brand-points">
            <li>
              <span className="adm-point-dot" aria-hidden="true" />
              Role-protected JWT authentication
            </li>
            <li>
              <span className="adm-point-dot" aria-hidden="true" />
              Server-enforced authorization &amp; rate limiting
            </li>
            <li>
              <span className="adm-point-dot" aria-hidden="true" />
              Draft &amp; publish controls for public content
            </li>
          </ul>
        </aside>

        {/* Right Sign-In Card */}
        <main className="adm-login-card-wrap">
          <form onSubmit={handleSubmit} className="adm-login-card" noValidate>
            <div className="adm-login-mobile-brand">
              <FSLogo size={38} />
              <span>Firomsa<span className="adm-cyan"> Abdi</span></span>
            </div>

            <div className="adm-login-header">
              <h2>Administrator Sign In</h2>
              <p>Sign in to access the protected dashboard.</p>
            </div>

            {sessionExpired && !errorMsg && (
              <div className="adm-alert adm-alert-info" role="status">
                Your session expired. Please sign in again.
              </div>
            )}

            {errorMsg && (
              <div className="adm-alert adm-alert-error" role="alert">
                {errorMsg}
              </div>
            )}

            <div className="adm-field">
              <label htmlFor="username">Username</label>
              <div className="adm-input-wrap">
                <svg className="adm-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <input
                  type="text"
                  id="username"
                  name="username"
                  placeholder="Enter username"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="adm-field">
              <div className="adm-label-row">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password" className="adm-forgot-link">
                  Forgot password?
                </Link>
              </div>
              <div className="adm-input-wrap">
                <svg className="adm-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="adm-toggle-pw"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="adm-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="adm-spinner" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                'Sign In to Dashboard'
              )}
            </button>

            <div className="adm-login-footer">
              <Link to="/">← Back to Portfolio</Link>
              <span className="adm-secure-tag">Protected Area</span>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
};

export default Login;
