import React, { useMemo, useState } from 'react';
import { TechIcon, getTechMeta } from '../utils/techIcons';
import { useReducedMotion } from '../utils/useReducedMotion';
import './SkillsMatrix.css';

const CATEGORY_ORDER = ['Frontend', 'Backend', 'Database', 'Tools & DevOps'];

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

  // Strictly populated from real /api/skills + parsed /api/projects tech stacks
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
          category: bucket,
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

    return CATEGORY_ORDER.map((id) => ({
      id,
      title: id,
      items: Array.from(map[id].values()),
    })).filter((cat) => cat.items.length > 0);
  }, [skills, projects]);

  const activeItems = useMemo(() => {
    if (selectedCat === 'All') {
      const seen = new Set();
      const combined = [];
      buckets.forEach((b) => {
        b.items.forEach((item) => {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            combined.push(item);
          }
        });
      });
      return combined;
    }
    return buckets.find((b) => b.id === selectedCat)?.items || [];
  }, [buckets, selectedCat]);

  if (buckets.length === 0 || activeItems.length === 0) return null;

  // Repeat short lists enough times so the full-width strip never shows an empty gap
  const repeats = Math.max(1, Math.ceil(10 / activeItems.length));
  const primaryTrack = [];
  for (let r = 0; r < repeats; r++) {
    activeItems.forEach((item) =>
      primaryTrack.push({ item, key: `${selectedCat}-${r}-${item.id}`, isClone: r > 0 })
    );
  }

  // Keep linear speed calm and consistent regardless of how many items are active
  const durationSec = Math.max(22, Math.round(primaryTrack.length * 2.4));

  const renderItem = (item, key, isClone = false) => (
    <button
      key={key}
      type="button"
      className={`ts-logo-item ${isClone ? 'ts-badge-clone' : ''}`}
      title={item.tip}
      tabIndex={isClone ? -1 : 0}
      aria-hidden={isClone || undefined}
      onClick={() => onSelectTech && onSelectTech(item.name)}
    >
      <span className="ts-logo-icon" aria-hidden="true">
        <TechIcon name={item.name} size={22} />
      </span>
      <span className="ts-logo-label">{item.name}</span>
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

      {prefersReduced ? (
        <div className="ts-static-row">
          {activeItems.map((item) => renderItem(item, `${selectedCat}-static-${item.id}`, false))}
        </div>
      ) : (
        <div
          key={selectedCat}
          className="ts-marquee"
          style={{ '--ts-duration': `${durationSec}s` }}
          aria-label={`${selectedCat} technologies`}
        >
          <div className="ts-marquee-inner">
            <div className="ts-marquee-track">
              {primaryTrack.map(({ item, key, isClone }) => renderItem(item, key, isClone))}
            </div>
            <div className="ts-marquee-track ts-marquee-clone" aria-hidden="true">
              {primaryTrack.map(({ item, key }) => renderItem(item, `dup-${key}`, true))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SkillsMatrix;
