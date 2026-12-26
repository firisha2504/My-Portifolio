import React, { useMemo, useState, useEffect, useRef } from 'react';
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

/**
 * Evenly distributes items on a 3D unit sphere using the Fibonacci sphere algorithm.
 * For small filtered sets (<= 5), spreads items smoothly along a tilted equatorial ring.
 */
function buildSpherePoints(count) {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0, y: 0, z: 1 }];

  if (count <= 5) {
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return {
        x: Math.cos(angle) * 0.96,
        y: Math.sin(angle * 2) * 0.16,
        z: Math.sin(angle) * 0.96,
      };
    });
  }

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    return {
      x: Math.cos(theta) * r,
      y: y * 0.88,
      z: Math.sin(theta) * r,
    };
  });
}

const SkillsMatrix = ({ skills = [], projects = [], onSelectTech }) => {
  const [selectedCat, setSelectedCat] = useState('All');
  const prefersReduced = useReducedMotion();

  const stageRef = useRef(null);
  const itemRefs = useRef([]);
  const pausedRef = useRef(false);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const angleRef = useRef({ yaw: 0, pitch: 0.24 }); // ~14° Earth axial tilt
  const radiusRef = useRef(155);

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

  const basePoints = useMemo(() => buildSpherePoints(activeItems.length), [activeItems.length]);

  // Adapt globe radius smoothly to screen/container width
  useEffect(() => {
    if (prefersReduced) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;

    const updateRadius = () => {
      const w = el.clientWidth || 360;
      radiusRef.current = Math.max(100, Math.min(162, Math.round(w * 0.36)));
    };
    updateRadius();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateRadius);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateRadius);
    return () => window.removeEventListener('resize', updateRadius);
  }, [prefersReduced]);

  // Smooth 60fps 3D globe rotation using direct DOM transforms (zero React re-renders per frame)
  useEffect(() => {
    if (prefersReduced || activeItems.length === 0) return undefined;

    itemRefs.current = itemRefs.current.slice(0, activeItems.length);
    let rafId = 0;
    let lastTime = performance.now();

    const applyPositions = () => {
      const { yaw, pitch } = angleRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);
      const radius = radiusRef.current;

      for (let i = 0; i < basePoints.length; i++) {
        const node = itemRefs.current[i];
        if (!node) continue;

        const p = basePoints[i];
        // Rotate around Y axis (world spin)
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;
        // Tilt around X axis (Earth axial tilt)
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        // Perspective depth mapping
        const depth = (z2 + 1) / 2; // 0 = back, 1 = front
        const scale = 0.62 + depth * 0.52;
        const opacity = 0.28 + depth * 0.72;
        const tx = x1 * radius;
        const ty = y2 * radius * 0.84;

        node.style.transform = `translate3d(-50%, -50%, 0) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = String(Math.round(depth * 100));
      }
    };

    applyPositions();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!pausedRef.current && !dragRef.current.active) {
        angleRef.current.yaw += dt * 0.42;
      }

      applyPositions();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const onWindowPointerUp = () => {
      dragRef.current.active = false;
      pausedRef.current = false;
    };
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    };
  }, [prefersReduced, activeItems.length, basePoints]);

  if (buckets.length === 0 || activeItems.length === 0) return null;

  const handlePointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    angleRef.current.yaw += dx * 0.008;
    angleRef.current.pitch = Math.max(-0.65, Math.min(0.65, angleRef.current.pitch + dy * 0.006));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    pausedRef.current = false;
  };

  const handlePointerEnter = (e) => {
    // Only pause on real mouse hover—touch taps do not fire mouseleave cleanly
    if (e.pointerType === 'mouse') {
      pausedRef.current = true;
    }
  };

  const handlePointerLeave = (e) => {
    if (e.pointerType === 'mouse') {
      pausedRef.current = false;
    }
    dragRef.current.active = false;
  };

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
          {activeItems.map((item) => (
            <button
              key={`${selectedCat}-static-${item.id}`}
              type="button"
              className="ts-globe-item is-static"
              title={item.tip}
              onClick={() => onSelectTech && onSelectTech(item.name)}
            >
              <span className="ts-globe-icon" aria-hidden="true">
                <TechIcon name={item.name} size={24} />
              </span>
              <span className="ts-globe-label">{item.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <div
          ref={stageRef}
          className="ts-globe-stage"
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={`Interactive rotating globe of ${selectedCat} technologies`}
        >
          {/* Subtle world meridian & equator rings */}
          <div className="ts-globe-rings" aria-hidden="true">
            <span className="ts-ring ts-ring-outer" />
            <span className="ts-ring ts-ring-equator" />
            <span className="ts-ring ts-ring-meridian" />
            <span className="ts-globe-glow" />
          </div>

          {activeItems.map((item, idx) => (
            <button
              key={`${selectedCat}-${item.id}`}
              ref={(el) => { itemRefs.current[idx] = el; }}
              type="button"
              className="ts-globe-item"
              title={item.tip}
              onFocus={(e) => {
                // Only pause for keyboard focus, not mobile touch taps
                if (e.target.matches && e.target.matches(':focus-visible')) {
                  pausedRef.current = true;
                }
              }}
              onBlur={() => { pausedRef.current = false; }}
              onClick={() => onSelectTech && onSelectTech(item.name)}
            >
              <span className="ts-globe-icon" aria-hidden="true">
                <TechIcon name={item.name} size={24} />
              </span>
              <span className="ts-globe-label">{item.name}</span>
            </button>
          ))}

          <span className="ts-globe-hint" aria-hidden="true">
            Drag to rotate · Click any logo to filter projects
          </span>
        </div>
      )}
    </section>
  );
};

export default SkillsMatrix;
