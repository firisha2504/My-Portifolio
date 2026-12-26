import React, { useMemo, useState } from 'react';
import { TechIcon, getTechMeta } from '../utils/techIcons';
import { useReducedMotion } from '../utils/useReducedMotion';
import './SkillsMatrix.css';

const CATEGORY_META = [
  {
    id: 'Frontend',
    title: 'Frontend',
    tone: 'cyan',
    duration: '19s',
    icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  },
  {
    id: 'Backend',
    title: 'Backend',
    tone: 'blue',
    duration: '23s',
    icon: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><circle cx="6" cy="6" r="1"/><circle cx="6" cy="18" r="1"/>',
  },
  {
    id: 'Database',
    title: 'Database',
    tone: 'teal',
    duration: '21s',
    icon: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  },
  {
    id: 'Tools & DevOps',
    title: 'Tools & DevOps',
    tone: 'gold',
    duration: '25s',
    icon: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  },
];

const TECH_TOOLTIPS = {
  react: 'Component-driven UI library for modern web apps.',
  javascript: 'Core scripting language powering frontend & Node.js.',
  typescript: 'Typed JavaScript for safer, maintainable codebases.',
  html5: 'Semantic markup for accessible web structure.',
  css3: 'Responsive layouts, flexbox, grid, and smooth motion.',
  tailwind: 'Utility-first CSS framework for rapid UI styling.',
  nodejs: 'Event-driven JavaScript runtime for backend services.',
  express: 'Lightweight web framework for REST APIs.',
  restapi: 'Structured HTTP endpoints for client-server data.',
  mysql: 'Relational SQL database for structured application data.',
  postgresql: 'Advanced open-source relational database system.',
  mongodb: 'Flexible document database for JSON-like records.',
  redis: 'Fast in-memory store for caching and sessions.',
  git: 'Distributed version control for source code history.',
  github: 'Code hosting, pull requests, and collaboration.',
  docker: 'Containerization for consistent deployments.',
  linux: 'Server environment, CLI tooling, and hosting.',
  vscode: 'Primary code editor and debugging workspace.',
  postman: 'API testing, collections, and automated request checks.',
  vite: 'Fast frontend build tool and local dev server.',
  figma: 'Interface prototyping and wireframe collaboration.',
};

const EXCLUDED_GRAPHIC_TOOL = /photoshop|illustrator|adobe\s*ps|adobe\s*ai|graphic\s*design|coreldraw|indesign|canva/i;

function classifySkill(rawCategory = '', name = '') {
  const c = String(rawCategory).toLowerCase();
  const n = String(name).toLowerCase();
  if (/front|mobile|react|html|css|next|tailwind|javascript|typescript|responsive/.test(`${c} ${n}`) && !/node/.test(n)) {
    return 'Frontend';
  }
  if (/back|api|node|express|auth|socket|graphql|python/.test(`${c} ${n}`)) {
    return 'Backend';
  }
  if (/data|mysql|postgres|mongo|prisma|redis|sql/.test(`${c} ${n}`)) {
    return 'Database';
  }
  return 'Tools & DevOps';
}

const SkillsMatrix = ({ skills = [], projects = [], onSelectTech }) => {
  const [selectedCat, setSelectedCat] = useState('All');
  const prefersReduced = useReducedMotion();

  // Strictly populated from real /api/skills + parsed /api/projects tech stacks (no invented skills)
  const buckets = useMemo(() => {
    const map = {
      Frontend: new Map(),
      Backend: new Map(),
      Database: new Map(),
      'Tools & DevOps': new Map(),
    };

    const add = (rawName, rawCat = '') => {
      const clean = String(rawName || '').trim();
      if (!clean || EXCLUDED_GRAPHIC_TOOL.test(`${rawCat} ${clean}`)) return;
      const meta = getTechMeta(clean);
      const bucket = classifySkill(rawCat || meta.category, clean);
      if (!map[bucket].has(meta.id)) {
        map[bucket].set(meta.id, {
          id: meta.id,
          name: clean,
          tip: TECH_TOOLTIPS[meta.id] || `${clean} — used in Firomsa's portfolio`,
        });
      }
    };

    skills.forEach((s) => add(s.name, s.category));
    projects.forEach((p) => {
      (p.tech_stack || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => add(t));
    });

    return CATEGORY_META.map((cat) => ({
      ...cat,
      items: Array.from(map[cat.id].values()),
    })).filter((cat) => cat.items.length > 0);
  }, [skills, projects]);

  const visibleBuckets = useMemo(() => {
    if (selectedCat === 'All') return buckets;
    return buckets.filter((b) => b.id === selectedCat);
  }, [buckets, selectedCat]);

  if (buckets.length === 0) return null;

  const renderBadge = (item, key, isClone = false) => (
    <button
      key={key}
      type="button"
      className={`ts-badge ${isClone ? 'ts-badge-clone' : ''}`}
      title={item.tip}
      tabIndex={isClone ? -1 : 0}
      aria-hidden={isClone || undefined}
      onClick={() => onSelectTech && onSelectTech(item.name)}
    >
      <span className="ts-badge-logo" aria-hidden="true">
        <TechIcon name={item.name} size={16} />
      </span>
      <span>{item.name}</span>
    </button>
  );

  return (
    <section
      id="skills"
      className={`ts-wrap ${prefersReduced ? 'is-reduced' : ''}`}
      aria-label="Technology Stack"
    >
      <div className="ts-head">
        <div>
          <span className="ts-eyebrow">TECH STACK</span>
          <h3>Tools &amp; Technologies I Work With</h3>
        </div>

        <div className="ts-filters" role="tablist" aria-label="Filter technology categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCat === 'All'}
            className={`ts-filter-btn ${selectedCat === 'All' ? 'is-active' : ''}`}
            onClick={() => setSelectedCat('All')}
          >
            All
          </button>
          {buckets.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={selectedCat === b.id}
              className={`ts-filter-btn ${selectedCat === b.id ? 'is-active' : ''}`}
              onClick={() => setSelectedCat(b.id)}
            >
              {b.title}
            </button>
          ))}
        </div>
      </div>

      <div key={selectedCat} className={`ts-grid ${visibleBuckets.length === 1 ? 'is-single' : ''}`}>
        {visibleBuckets.map((cat) => {
          // Ensure short categories still fill the card width seamlessly for the loop
          const baseRepeats = selectedCat === 'All'
            ? Math.max(1, Math.ceil(4 / cat.items.length))
            : Math.max(1, Math.ceil(6 / cat.items.length));

          const primaryTrack = [];
          for (let r = 0; r < baseRepeats; r++) {
            cat.items.forEach((item) => primaryTrack.push({ item, key: `${cat.id}-p-${r}-${item.id}`, isClone: r > 0 }));
          }

          return (
            <article
              key={cat.id}
              className={`ts-card tone-${cat.tone}`}
              style={{ '--ts-duration': cat.duration }}
            >
              <div className="ts-card-head">
                <span className="ts-cat-icon" aria-hidden="true">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    dangerouslySetInnerHTML={{ __html: cat.icon }}
                  />
                </span>
                <h4>{cat.title}</h4>
              </div>

              {prefersReduced ? (
                <div className="ts-badges">
                  {cat.items.map((item) => renderBadge(item, `${cat.id}-static-${item.id}`, false))}
                </div>
              ) : (
                <div className="ts-marquee" aria-label={`${cat.title} technologies`}>
                  <div className="ts-marquee-inner">
                    <div className="ts-marquee-track">
                      {primaryTrack.map(({ item, key, isClone }) => renderBadge(item, key, isClone))}
                    </div>
                    <div className="ts-marquee-track ts-marquee-clone" aria-hidden="true">
                      {primaryTrack.map(({ item, key }) => renderBadge(item, `dup-${key}`, true))}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default SkillsMatrix;
