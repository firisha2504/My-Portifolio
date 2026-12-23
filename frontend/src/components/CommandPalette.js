import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './CommandPalette.css';

const CommandPalette = ({ isOpen, onClose, toggleTheme, onReplayIntro, email = 'naniabdi2504@gmail.com' }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [toast, setToast] = useState('');
  const inputRef = useRef(null);

  const commands = useMemo(
    () => [
      { id: 'home', label: 'Home', group: 'Navigate', action: () => navigate('/') },
      { id: 'about', label: 'About', group: 'Navigate', action: () => navigate('/#about') },
      { id: 'skills', label: 'Skills & Tech Universe', group: 'Navigate', action: () => navigate('/#ecosystem') },
      { id: 'projects', label: 'Projects', group: 'Navigate', action: () => navigate('/projects') },
      { id: 'designs', label: 'Design Gallery', group: 'Navigate', action: () => navigate('/designs') },
      { id: 'services', label: 'Services', group: 'Navigate', action: () => navigate('/#services') },
      { id: 'recruiter', label: 'Recruiter Brief (1-Min Summary)', group: 'Navigate', action: () => navigate('/recruiter') },
      { id: 'resume', label: 'Resume / CV', group: 'Navigate', action: () => navigate('/resume') },
      { id: 'contact', label: 'Contact', group: 'Navigate', action: () => navigate('/contact') },
      { id: 'theme', label: 'Toggle Dark / Light Theme', group: 'Actions', action: () => toggleTheme && toggleTheme() },
      { id: 'intro', label: 'Replay Intro Animation', group: 'Actions', action: () => onReplayIntro && onReplayIntro() },
      {
        id: 'copy-email',
        label: `Copy Email (${email})`,
        group: 'Actions',
        action: async () => {
          try {
            await navigator.clipboard.writeText(email);
            setToast('Email copied to clipboard!');
            setTimeout(() => setToast(''), 1800);
          } catch (_) {}
        },
        keepOpen: true,
      },
    ],
    [navigate, toggleTheme, onReplayIntro, email]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        const cmd = filtered[activeIdx];
        cmd.action();
        if (!cmd.keepOpen) onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, filtered, activeIdx, onClose]);

  if (!isOpen) return null;

  return (
    <div className="cmd-backdrop" role="dialog" aria-modal="true" aria-label="Quick command palette" onClick={onClose}>
      <div className="cmd-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-search-row">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Jump to a page or run an action..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search commands"
          />
          <button type="button" className="cmd-esc" onClick={onClose} aria-label="Close command palette">
            ESC
          </button>
        </div>

        <ul className="cmd-list" role="listbox">
          {filtered.length === 0 ? (
            <li className="cmd-empty">No commands matching “{query}”.</li>
          ) : (
            filtered.map((cmd, idx) => (
              <li key={cmd.id} role="option" aria-selected={idx === activeIdx}>
                <button
                  type="button"
                  className={`cmd-item ${idx === activeIdx ? 'is-active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    cmd.action();
                    if (!cmd.keepOpen) onClose();
                  }}
                >
                  <span>{cmd.label}</span>
                  <small>{cmd.group}</small>
                </button>
              </li>
            ))
          )}
        </ul>

        {toast && <div className="cmd-toast">{toast}</div>}
      </div>
    </div>
  );
};

export default CommandPalette;
