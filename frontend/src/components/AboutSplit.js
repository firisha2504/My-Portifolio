import React, { useState } from 'react';
import './AboutSplit.css';

const MODES = [
  { id: 'developer', label: 'Developer' },
  { id: 'both', label: 'Dual Craft' },
  { id: 'designer', label: 'Designer' },
];

const DEV_CAPABILITIES = [
  { title: 'Programming', desc: 'Clean, maintainable code with modern JavaScript workflows.', icon: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>' },
  { title: 'Frontend Engineering', desc: 'Responsive, accessible React interfaces with smooth motion.', icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>' },
  { title: 'Backend Development', desc: 'Structured Node.js and Express servers built for reliability.', icon: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><circle cx="6" cy="6" r="1"/><circle cx="6" cy="18" r="1"/>' },
  { title: 'Database Architecture', desc: 'Relational schemas, indexing, and clean data modeling.', icon: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>' },
  { title: 'API Development', desc: 'Validated REST endpoints with JWT authentication and security.', icon: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 10.7l6.8-3.4M8.6 13.3l6.8 3.4"/>' },
  { title: 'Problem Solving', desc: 'Translating real requirements into scalable technical systems.', icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>' },
];

const DESIGN_CAPABILITIES = [
  { title: 'Visual Design', desc: 'Clear hierarchy, balanced typography, and refined composition.', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>' },
  { title: 'Branding', desc: 'Distinctive visual identities tailored around purpose.', icon: '<polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 16.8 5.5 21 7.5 14 2 9 9 9 12 2"/>' },
  { title: 'Photoshop', desc: 'Image compositing, retouching, and digital visual assets.', icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16V8h3a2 2 0 1 1 0 4H8"/>' },
  { title: 'Illustrator', desc: 'Precision vector graphics, custom logos, and scalable icons.', icon: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>' },
  { title: 'UI Design', desc: 'Cohesive interfaces designed for clarity and usability.', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
  { title: 'Creative Thinking', desc: 'Exploring fresh visual directions that elevate user experience.', icon: '<path d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.2L12 16.4 5.7 20.8 8 13.6 2 9.2h7.6L12 2z"/>' },
];

const CapIcon = ({ paths }) => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: paths }}
  />
);

const AboutSplit = () => {
  const [focus, setFocus] = useState('both'); // 'developer' | 'both' | 'designer'
  const activeIndex = MODES.findIndex((m) => m.id === focus);

  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setFocus(MODES[(idx + 1) % MODES.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setFocus(MODES[(idx - 1 + MODES.length) % MODES.length].id);
    }
  };

  return (
    <div className={`ds-wrap mode-${focus}`}>
      {/* Segmented Identity Switcher with Smooth Sliding Indicator */}
      <div className="ds-switcher" role="tablist" aria-label="Identity showcase mode">
        <span
          className={`ds-slider tone-${focus}`}
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
          aria-hidden="true"
        />
        {MODES.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={focus === m.id}
            tabIndex={focus === m.id ? 0 : -1}
            className={`ds-tab ${focus === m.id ? 'is-active' : ''}`}
            onClick={() => setFocus(m.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Dual Craft Statement Banner */}
      {focus === 'both' && (
        <p className="ds-dual-tagline">
          Engineering meets creativity. I build functional systems and design experiences people enjoy using.
        </p>
      )}

      {/* Showcase Composition */}
      <div className="ds-grid">
        {/* Developer Panel */}
        <article className="ds-panel ds-dev">
          <div className="ds-bg-pattern dev-grid" aria-hidden="true" />
          <div className="ds-panel-head">
            <span className="ds-pill cyan">Developer</span>
            <h3>Full Stack Development</h3>
            <p>Architecting responsive interfaces, reliable APIs, and scalable data layers.</p>
          </div>

          <div className="ds-cap-grid">
            {DEV_CAPABILITIES.map((cap) => (
              <div key={cap.title} className="ds-cap-item">
                <span className="ds-cap-icon cyan">
                  <CapIcon paths={cap.icon} />
                </span>
                <div>
                  <strong>{cap.title}</strong>
                  <span>{cap.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </article>

        {/* Subtle Animated Connection Bridge in Dual Craft Mode */}
        {focus === 'both' && (
          <div className="ds-bridge" aria-hidden="true">
            <span className="ds-bridge-line" />
            <span className="ds-bridge-core">+</span>
            <span className="ds-bridge-line" />
          </div>
        )}

        {/* Designer Panel */}
        <article className="ds-panel ds-des">
          <div className="ds-bg-pattern des-bezier" aria-hidden="true">
            <svg viewBox="0 0 220 120" fill="none">
              <path d="M10 100 C70 8, 150 112, 210 20" stroke="rgba(255,215,0,0.34)" strokeWidth="1.5" />
              <circle cx="10" cy="100" r="3.5" fill="#ffd700" />
              <circle cx="210" cy="20" r="3.5" fill="#00e5ff" />
            </svg>
          </div>
          <div className="ds-panel-head">
            <span className="ds-pill gold">Visual Craft</span>
            <h3>Graphic &amp; Digital Design</h3>
            <p>Crafting expressive visual identities, digital graphics, and intuitive UI systems.</p>
          </div>

          <div className="ds-cap-grid">
            {DESIGN_CAPABILITIES.map((cap) => (
              <div key={cap.title} className="ds-cap-item">
                <span className="ds-cap-icon gold">
                  <CapIcon paths={cap.icon} />
                </span>
                <div>
                  <strong>{cap.title}</strong>
                  <span>{cap.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};

export default AboutSplit;
