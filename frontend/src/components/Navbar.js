import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import FSLogo from './FSLogo';
import './Navbar.css';

const Navbar = ({ theme, toggleTheme, cursorEnabled, toggleCursor, onReplayIntro, onOpenPalette }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const isHomePage = location.pathname === '/';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  // Scroll-spy for Home sections
  useEffect(() => {
    if (!isHomePage) return;
    const ids = ['hero', 'about', 'projects', 'github', 'contact'];
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0.05 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHomePage]);

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (isHomePage) {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="logo" onClick={() => setIsMobileMenuOpen(false)}>
          <FSLogo size={34} />
          <span className="logo-text">
            Firomsa<span className="logo-accent">.dev</span>
          </span>
        </Link>

        <button
          className={`mobile-menu-toggle ${isMobileMenuOpen ? 'active' : ''}`}
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div
          className={`mobile-menu-overlay ${isMobileMenuOpen ? 'active' : ''}`}
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>

        <ul className={`nav-links ${isMobileMenuOpen ? 'mobile-active' : ''}`}>
          <button
            className="mobile-menu-close"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>

          {!isDashboard && (
            <>
              <li>
                <a
                  href="#hero"
                  onClick={(e) => (isHomePage ? scrollToSection(e, 'hero') : navigate('/'))}
                  className={isHomePage && activeSection === 'hero' ? 'active' : ''}
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => scrollToSection(e, 'about')}
                  className={(isHomePage && activeSection === 'about') || location.pathname === '/about' ? 'active' : ''}
                >
                  About
                </a>
              </li>
              <li>
                <Link
                  to="/projects"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={(isHomePage && activeSection === 'projects') || location.pathname.startsWith('/projects') ? 'active' : ''}
                >
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  to="/designs"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={location.pathname === '/designs' ? 'active' : ''}
                >
                  Designs
                </Link>
              </li>
              <li>
                <Link
                  to="/resume"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={location.pathname === '/resume' ? 'active' : ''}
                >
                  Resume
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={(isHomePage && activeSection === 'contact') || location.pathname === '/contact' ? 'active' : ''}
                >
                  Contact
                </Link>
              </li>
            </>
          )}

          {!isDashboard && (
            <li className="nav-utility-group">
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onReplayIntro();
                  }}
                  className="nav-icon-btn replay-intro-btn"
                  title="Replay intro"
                  aria-label="Replay intro animation"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="theme-toggle"
                aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              >
                {theme === 'light' ? '🌙' : '☀️'}
              </button>
            </li>
          )}

          {isDashboard && (
            <li>
              <button type="button" onClick={toggleTheme} className="theme-toggle">
                {theme === 'light' ? '🌙' : '☀️'}
              </button>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
