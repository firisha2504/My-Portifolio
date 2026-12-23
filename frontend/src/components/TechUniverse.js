import React, { useMemo, useState } from 'react';
import { TechIcon, getTechMeta, matchesTechFilter } from '../utils/techIcons';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useInView } from '../utils/useInView';
import './TechUniverse.css';

// Honest fallback ONLY when API is offline: matches technologies already stated on Firomsa's site/brief
const FALLBACK_TECHS = ['React.js', 'Node.js', 'Express', 'MySQL', 'JavaScript', 'HTML5', 'CSS3', 'Photoshop', 'Illustrator'];

const TechUniverse = ({ skills = [], projects = [], selectedTech = '', onSelectTech, onSelectProject }) => {
  const [hoveredTech, setHoveredTech] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const prefersReduced = useReducedMotion();
  const [ref, inView] = useInView({ threshold: 0.12 });

  // Merge real skills + real project tech_stack values (deduplicated)
  const nodes = useMemo(() => {
    const map = new Map();

    const addTech = (rawName, fallbackCategory = '') => {
      const clean = String(rawName || '').trim();
      if (!clean) return;
      const meta = getTechMeta(clean);
      const key = meta.id;
      if (!map.has(key)) {
        map.set(key, {
          key,
          name: clean,
          color: meta.color,
          category: fallbackCategory || meta.category || 'Tech',
          projects: [],
        });
      }
    };

    skills.forEach((s) => addTech(s.name, s.category));
    projects.forEach((p) => {
      (p.tech_stack || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((tech) => addTech(tech));
    });

    if (map.size === 0) {
      FALLBACK_TECHS.forEach((t) => addTech(t));
    }

    const list = Array.from(map.values()).slice(0, 18);

    // Compute real project associations
    list.forEach((node) => {
      node.projects = projects.filter((p) => matchesTechFilter(p, node.name));
    });

    // Arrange in balanced organic concentric rings (SVG coordinate space 0..1000 x 0..420)
    const cx = 500;
    const cy = 205;
    const innerCount = Math.min(6, list.length);
    const outerCount = Math.max(0, list.length - innerCount);

    return list.map((node, i) => {
      if (i < innerCount) {
        const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
        const rx = 180;
        const ry = 105;
        return {
          ...node,
          x: cx + Math.cos(angle) * rx,
          y: cy + Math.sin(angle) * ry,
          floatDelay: (i * 0.45).toFixed(2),
          ring: 1,
        };
      }
      const oi = i - innerCount;
      const angle = (oi / outerCount) * Math.PI * 2 - Math.PI / 2 + 0.25;
      const rx = 385;
      const ry = 158;
      return {
        ...node,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
        floatDelay: (i * 0.35).toFixed(2),
        ring: 2,
      };
    });
  }, [skills, projects]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    nodes.forEach((n) => set.add(n.category));
    return Array.from(set);
  }, [nodes]);

  const visibleNodes = useMemo(() => {
    if (activeCategory === 'All') return nodes;
    return nodes.filter((n) => n.category === activeCategory);
  }, [nodes, activeCategory]);

  // Build real constellation edges between technologies that appear together in the same project
  // plus soft structural ring edges for visual cohesion
  const edges = useMemo(() => {
    const pairs = [];
    const seen = new Set();

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const sharedProjects = a.projects.filter((p) => b.projects.some((bp) => bp.id === p.id));
        if (sharedProjects.length > 0) {
          const id = `${a.key}-${b.key}`;
          if (!seen.has(id)) {
            seen.add(id);
            pairs.push({ a, b, strong: true, count: sharedProjects.length });
          }
        }
      }
    }

    // Add gentle ring links so ecosystem looks connected even when no projects are loaded
    for (let i = 0; i < nodes.length; i++) {
      const next = nodes[(i + 1) % nodes.length];
      const id = `${nodes[i].key}-${next.key}`;
      const rev = `${next.key}-${nodes[i].key}`;
      if (!seen.has(id) && !seen.has(rev)) {
        seen.add(id);
        pairs.push({ a: nodes[i], b: next, strong: false, count: 0 });
      }
    }

    return pairs;
  }, [nodes]);

  const focusKey = hoveredTech || selectedTech;
  const activeNode = nodes.find((n) => n.name === focusKey || n.key === focusKey);
  const matchingProjects = activeNode ? activeNode.projects : [];

  const handleNodeClick = (node) => {
    if (!onSelectTech) return;
    if (selectedTech === node.name) {
      onSelectTech('');
    } else {
      onSelectTech(node.name);
      const projEl = document.getElementById('projects');
      if (projEl && node.projects.length > 0) {
        setTimeout(() => {
          projEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 180);
      }
    }
  };

  return (
    <section
      id="ecosystem"
      ref={ref}
      className={`tech-universe-section ${inView || prefersReduced ? 'is-revealed' : ''}`}
    >
      <div className="container">
        <div className="section-header">
          <span className="section-badge">Interactive Ecosystem</span>
          <h2>Technology Universe</h2>
          <p>
            Explore connected tools across development & design — click any node to filter matching projects
          </p>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 2 && (
          <div className="universe-tabs" role="tablist" aria-label="Filter technologies by category">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                className={`universe-tab ${activeCategory === cat ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Desktop / Tablet Interactive Constellation Map */}
        <div className="universe-stage">
          <div className="universe-core-glow" aria-hidden="true" />
          <svg
            className="universe-edges"
            viewBox="0 0 1000 410"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            {/* Subtle orbital ellipses */}
            <ellipse cx="500" cy="205" rx="180" ry="105" className="universe-orbit-ellipse" />
            <ellipse cx="500" cy="205" rx="385" ry="158" className="universe-orbit-ellipse outer" />

            {/* Edges */}
            {edges.map((edge, idx) => {
              const isHighlighted =
                focusKey &&
                (edge.a.name === focusKey ||
                  edge.b.name === focusKey ||
                  edge.a.key === focusKey ||
                  edge.b.key === focusKey);
              return (
                <line
                  key={idx}
                  x1={edge.a.x}
                  y1={edge.a.y}
                  x2={edge.b.x}
                  y2={edge.b.y}
                  className={`universe-edge ${edge.strong ? 'is-strong' : ''} ${
                    isHighlighted ? 'is-highlighted' : ''
                  }`}
                />
              );
            })}
          </svg>

          {/* Center Core Node */}
          <div className="universe-center-core" aria-hidden="true">
            <span>{'</>'}</span>
            <small>STACK</small>
          </div>

          {/* Floating Interactive Tech Nodes */}
          <div className="universe-nodes-layer">
            {nodes.map((node) => {
              const isSelected = selectedTech === node.name;
              const isHovered = hoveredTech === node.name;
              const isDimmed = activeCategory !== 'All' && node.category !== activeCategory;
              return (
                <button
                  key={node.key}
                  type="button"
                  className={`tech-node ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''} ${
                    isDimmed ? 'is-dimmed' : ''
                  }`}
                  style={{
                    left: `${(node.x / 1000) * 100}%`,
                    top: `${(node.y / 410) * 100}%`,
                    '--node-color': node.color,
                    '--float-delay': `${node.floatDelay}s`,
                  }}
                  onMouseEnter={() => setHoveredTech(node.name)}
                  onMouseLeave={() => setHoveredTech('')}
                  onFocus={() => setHoveredTech(node.name)}
                  onBlur={() => setHoveredTech('')}
                  onClick={() => handleNodeClick(node)}
                  aria-pressed={isSelected}
                  aria-label={`Filter projects by ${node.name}${
                    node.projects.length > 0 ? ` (${node.projects.length} matching)` : ''
                  }`}
                >
                  <span className="tech-node-icon">
                    <TechIcon name={node.name} size={20} />
                  </span>
                  <span className="tech-node-label">{node.name}</span>
                  {node.projects.length > 0 && (
                    <span className="tech-node-count">{node.projects.length}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Grid Layout (cleaner, zero overlap) */}
        <div className="universe-mobile-grid">
          {visibleNodes.map((node) => {
            const isSelected = selectedTech === node.name;
            return (
              <button
                key={node.key}
                type="button"
                className={`universe-mobile-chip ${isSelected ? 'is-selected' : ''}`}
                style={{ '--node-color': node.color }}
                onClick={() => handleNodeClick(node)}
              >
                <TechIcon name={node.name} size={18} />
                <span>{node.name}</span>
                {node.projects.length > 0 && <small>{node.projects.length}</small>}
              </button>
            );
          })}
        </div>

        {/* Live Connected Projects Preview Strip */}
        <div className="universe-inspector">
          {activeNode ? (
            <div className="inspector-content">
              <div className="inspector-header">
                <TechIcon name={activeNode.name} size={22} />
                <strong>{activeNode.name}</strong>
                <span className="inspector-cat">{activeNode.category}</span>
                {selectedTech && (
                  <button
                    type="button"
                    className="inspector-clear"
                    onClick={() => onSelectTech && onSelectTech('')}
                  >
                    Clear Filter ✕
                  </button>
                )}
              </div>

              {matchingProjects.length > 0 ? (
                <div className="inspector-projects">
                  <span className="inspector-label">Connected Projects:</span>
                  {matchingProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="inspector-project-pill"
                      onClick={() => onSelectProject && onSelectProject(p)}
                    >
                      {p.title} →
                    </button>
                  ))}
                </div>
              ) : (
                <p className="inspector-empty">
                  Core technology in Firomsa's toolkit. Click another node or browse Featured Projects below.
                </p>
              )}
            </div>
          ) : (
            <p className="inspector-hint">
              Hover or click any technology node to inspect its connections and filter projects.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default TechUniverse;
