import React, { useState } from 'react';
import { TechIcon } from '../utils/techIcons';
import './AboutSplit.css';

const DEV_ITEMS = [
  { label: 'Programming', detail: 'Clean, maintainable code across modern JavaScript stacks' },
  { label: 'Architecture', detail: 'Modular components, structured APIs, and scalable data flows' },
  { label: 'Backend', detail: 'Node.js, Express, REST endpoints, authentication, and databases' },
  { label: 'Frontend', detail: 'Responsive React interfaces with smooth interactive motion' },
  { label: 'Problem solving', detail: 'Turning complex requirements into reliable digital tools' },
];

const DESIGN_ITEMS = [
  { label: 'Visual design', detail: 'Clear hierarchy, balanced typography, and cohesive layouts' },
  { label: 'Branding', detail: 'Distinctive visual identities crafted around purpose' },
  { label: 'Photoshop', detail: 'Image compositing, retouching, and digital visual assets' },
  { label: 'Illustrator', detail: 'Vector artwork, geometric logos, icons, and scalable graphics' },
  { label: 'Creative thinking', detail: 'Merging aesthetics with usability for memorable experiences' },
];

const AboutSplit = () => {
  const [focus, setFocus] = useState('both'); // 'both' | 'developer' | 'designer'

  return (
    <div className={`about-split focus-${focus}`}>
      <div className="split-switcher" role="group" aria-label="Switch focus between Developer and Designer">
        <button
          type="button"
          className={`split-switch-btn ${focus === 'developer' ? 'is-active' : ''}`}
          onClick={() => setFocus(focus === 'developer' ? 'both' : 'developer')}
        >
          <span>{'</>'}</span> Developer
        </button>
        <button
          type="button"
          className={`split-switch-btn ${focus === 'both' ? 'is-active' : ''}`}
          onClick={() => setFocus('both')}
        >
          Dual Craft
        </button>
        <button
          type="button"
          className={`split-switch-btn designer ${focus === 'designer' ? 'is-active' : ''}`}
          onClick={() => setFocus(focus === 'designer' ? 'both' : 'designer')}
        >
          <span>✦</span> Designer
        </button>
      </div>

      <div className="split-panels">
        {/* Developer Panel */}
        <article
          className="split-panel panel-developer"
          onMouseEnter={() => focus === 'both' && setFocus('developer')}
          onMouseLeave={() => focus === 'developer' && setFocus('both')}
        >
          <div className="panel-bg-motif code-motif" aria-hidden="true">
            <pre>{`const craft = () => ({\n  architecture: 'clean',\n  stack: 'full',\n  ui: 'interactive'\n});`}</pre>
          </div>
          <div className="panel-header">
            <span className="panel-pill cyan">{'</>'} Engineering</span>
            <h3>Developer</h3>
            <p>Logic, systems, and responsive full-stack engineering</p>
          </div>

          <ul className="panel-list">
            {DEV_ITEMS.map((item) => (
              <li key={item.label}>
                <span className="panel-bullet cyan" />
                <div>
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="panel-tool-strip">
            <span className="panel-tool"><TechIcon name="React" size={16} /> React</span>
            <span className="panel-tool"><TechIcon name="Node.js" size={16} /> Node.js</span>
            <span className="panel-tool"><TechIcon name="MySQL" size={16} /> SQL</span>
            <span className="panel-tool"><TechIcon name="Git" size={16} /> Git</span>
          </div>
        </article>

        {/* Designer Panel */}
        <article
          className="split-panel panel-designer"
          onMouseEnter={() => focus === 'both' && setFocus('designer')}
          onMouseLeave={() => focus === 'designer' && setFocus('both')}
        >
          <div className="panel-bg-motif design-motif" aria-hidden="true">
            <svg viewBox="0 0 220 120" fill="none">
              <path d="M12 96 C68 12, 148 118, 208 24" stroke="rgba(255,215,0,0.45)" strokeWidth="1.6" />
              <circle cx="12" cy="96" r="4" fill="#ffd700" />
              <circle cx="208" cy="24" r="4" fill="#00e5ff" />
              <line x1="68" y1="12" x2="12" y2="96" stroke="rgba(0,229,255,0.35)" strokeDasharray="3 4" />
              <line x1="148" y1="118" x2="208" y2="24" stroke="rgba(0,229,255,0.35)" strokeDasharray="3 4" />
              <rect x="64" y="8" width="8" height="8" stroke="#00e5ff" fill="rgba(5,10,20,0.8)" />
              <rect x="144" y="114" width="8" height="8" stroke="#00e5ff" fill="rgba(5,10,20,0.8)" />
            </svg>
          </div>
          <div className="panel-header">
            <span className="panel-pill gold">✦ Visual Craft</span>
            <h3>Designer</h3>
            <p>Visual storytelling, identity, and expressive digital design</p>
          </div>

          <ul className="panel-list">
            {DESIGN_ITEMS.map((item) => (
              <li key={item.label}>
                <span className="panel-bullet gold" />
                <div>
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="panel-tool-strip">
            <span className="panel-tool"><TechIcon name="Photoshop" size={16} /> Photoshop</span>
            <span className="panel-tool"><TechIcon name="Illustrator" size={16} /> Illustrator</span>
            <span className="panel-tool"><TechIcon name="Figma" size={16} /> UI Design</span>
          </div>
        </article>
      </div>
    </div>
  );
};

export default AboutSplit;
