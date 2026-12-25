import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import CinematicIntro from './components/CinematicIntro';
import CustomCursor from './components/CustomCursor';
import CommandPalette from './components/CommandPalette';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import DesignGallery from './pages/DesignGallery';
import RecruiterView from './pages/RecruiterView';
import Resume from './pages/Resume';
import Contact from './pages/Contact';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';
import API from './utils/api';
import './App.css';

function AppContent({
  theme,
  toggleTheme,
  cursorEnabled,
  toggleCursor,
  onReplayIntro,
  hasPython,
  setHasPython,
  siteSettings,
}) {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const isAuthPage =
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/forgot-password') ||
    location.pathname.startsWith('/reset-password');

  const [paletteOpen, setPaletteOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      {!isDashboard && !isAuthPage && <CustomCursor enabled={cursorEnabled} />}
      {!isDashboard && !isAuthPage && (
        <CommandPalette
          isOpen={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          toggleTheme={toggleTheme}
          onReplayIntro={onReplayIntro}
          email={siteSettings?.contact_email || 'naniabdi2504@gmail.com'}
        />
      )}
      {!isDashboard && !isAuthPage && (
        <Navbar
          theme={theme}
          toggleTheme={toggleTheme}
          cursorEnabled={cursorEnabled}
          toggleCursor={toggleCursor}
          onReplayIntro={onReplayIntro}
          onOpenPalette={() => setPaletteOpen(true)}
        />
      )}
      <Routes>
        <Route path="/" element={<Home onDetectPython={setHasPython} siteSettings={siteSettings} />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="/designs" element={<DesignGallery />} />
        <Route path="/recruiter" element={<RecruiterView />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/contact" element={<Contact siteSettings={siteSettings} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard/*" element={<ProtectedRoute><Dashboard theme={theme} toggleTheme={toggleTheme} /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isDashboard && !isAuthPage && <Footer siteSettings={siteSettings} />}
      {!isDashboard && !isAuthPage && <ScrollToTop />}
      <span data-has-python={hasPython ? '1' : '0'} style={{ display: 'none' }} aria-hidden="true" />
    </>
  );
}

function App() {
  const [theme, setTheme] = useState('dark');
  const [hasPython, setHasPython] = useState(false);
  const [siteSettings, setSiteSettings] = useState({});

  const [cursorEnabled, setCursorEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('fs_cursor_enabled');
      // Default off for a clean, distraction-free reading experience
      return saved === '1';
    } catch (_) {
      return false;
    }
  });

  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname;
    if (
      path.startsWith('/dashboard') ||
      path.startsWith('/login') ||
      path.startsWith('/reset-password') ||
      path.startsWith('/projects/') ||
      path.startsWith('/resume') ||
      path.startsWith('/recruiter')
    ) {
      return false;
    }
    try {
      return sessionStorage.getItem('fs_intro_seen') !== '1';
    } catch (_) {
      return true;
    }
  });

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  useEffect(() => {
    API.get('/content/settings')
      .then((res) => {
        if (res.data?.data) setSiteSettings(res.data.data);
      })
      .catch(() => {});

    const onSettingsUpdated = (e) => {
      if (e.detail) setSiteSettings((prev) => ({ ...prev, ...e.detail }));
    };
    window.addEventListener('site-settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('site-settings-updated', onSettingsUpdated);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const toggleCursor = () => {
    setCursorEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('fs_cursor_enabled', next ? '1' : '0');
      } catch (_) {}
      return next;
    });
  };

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowIntro(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="App">
        <CinematicIntro
          isOpen={showIntro}
          onComplete={handleIntroComplete}
          hasPython={hasPython}
        />
        <AppContent
          theme={theme}
          toggleTheme={toggleTheme}
          cursorEnabled={cursorEnabled}
          toggleCursor={toggleCursor}
          onReplayIntro={handleReplayIntro}
          hasPython={hasPython}
          setHasPython={setHasPython}
          siteSettings={siteSettings}
        />
      </div>
    </Router>
  );
}

export default App;
