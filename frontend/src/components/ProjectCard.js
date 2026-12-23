import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { TechIcon } from '../utils/techIcons';
import { getProjectPath } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useInView } from '../utils/useInView';
import './ProjectCard.css';

const MAX_CARD_TECHS = 4;

/**
 * Splits a comma-separated tech stack string into unique trimmed labels.
 */
export function parseTechStack(techStack = '') {
  return String(techStack)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Deterministically picks the best candidate for the Featured showcase
 * based ONLY on real project data completeness (never arbitrary).
 * Honors an explicit `is_featured` / `featured` flag first if present.
 */
export function selectFeaturedProject(projects = []) {
  if (!Array.isArray(projects) || projects.length < 2) {
    return { featured: null, isExplicit: false };
  }

  const explicit = projects.find((p) => p && (p.is_featured || p.featured));
  if (explicit) {
    return { featured: explicit, isExplicit: true };
  }

  const scoreProject = (p) => {
    let score = 0;
    if (p.image_url) score += 4;
    if (p.live_link) score += 3;
    if (p.github_link) score += 2;
    const descLen = (p.description || '').trim().length;
    if (descLen >= 100) score += 2;
    else if (descLen >= 40) score += 1;
    score += Math.min(parseTechStack(p.tech_stack).length, 4) * 0.5;
    return score;
  };

  let best = projects[0];
  let bestScore = scoreProject(best);

  for (let i = 1; i < projects.length; i++) {
    const s = scoreProject(projects[i]);
    if (s > bestScore) {
      best = projects[i];
      bestScore = s;
    }
  }

  // Only spotlight when the project has meaningful content (at least an image or links)
  if (!best.image_url && !best.live_link && !best.github_link) {
    return { featured: null, isExplicit: false };
  }

  return { featured: best, isExplicit: false };
}

const ExternalIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
  </svg>
);

const GitHubIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const ProjectCard = ({ project, index = 0, onSelect, activeFilter = '' }) => {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [hovered, setHovered] = useState(false);
  const prefersReduced = useReducedMotion();
  const [viewRef, inView] = useInView({ threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

  const techList = parseTechStack(project.tech_stack);
  const visibleTechs = techList.slice(0, MAX_CARD_TECHS);
  const extraCount = Math.max(0, techList.length - MAX_CARD_TECHS);
  const hiddenTechTitle = extraCount > 0 ? techList.slice(MAX_CARD_TECHS).join(', ') : '';

  const handleMouseMove = (e) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    // Restrained, professional tilt (±4deg)
    setTilt({
      rx: (0.5 - y) * 6,
      ry: (x - 0.5) * 7,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleOpen = () => {
    if (onSelect) onSelect(project);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpen();
    }
  };

  const delayMs = Math.min(index * 55, 300);

  return (
    <div
      ref={viewRef}
      className={`pg-card-shell ${inView || prefersReduced ? 'is-revealed' : ''}`}
      style={{ transitionDelay: prefersReduced ? '0ms' : `${delayMs}ms` }}
    >
      <article
        ref={cardRef}
        className={`pg-card ${hovered ? 'is-hovered' : ''}`}
        style={{
          '--glow-x': `${tilt.gx}%`,
          '--glow-y': `${tilt.gy}%`,
          transform: prefersReduced
            ? undefined
            : hovered
            ? `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-5px)`
            : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)',
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
        onClick={handleOpen}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`View details for ${project.title}`}
      >
        <div className="pg-card-spotlight" aria-hidden="true" />

        {/* Consistent 16:10 Preview Thumbnail */}
        <div className="pg-card-media">
          {project.image_url ? (
            <img
              src={project.image_url}
              alt={`${project.title} preview`}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="pg-card-media-fallback" aria-hidden="true">
              <span>{'</>'}</span>
            </div>
          )}
          <div className="pg-card-media-scrim" aria-hidden="true" />
        </div>

        {/* Compact Card Body */}
        <div className="pg-card-body">
          <h3 className="pg-card-title">{project.title}</h3>
          <p className="pg-card-desc">{project.description}</p>

          {techList.length > 0 && (
            <div className="pg-card-techs" aria-label="Technologies used">
              {visibleTechs.map((tech, i) => {
                const isMatched =
                  activeFilter && tech.toLowerCase().includes(activeFilter.toLowerCase());
                return (
                  <span
                    key={`${tech}-${i}`}
                    className={`pg-tech-badge ${isMatched ? 'is-matched' : ''}`}
                    style={{ '--badge-idx': i }}
                  >
                    <TechIcon name={tech} size={12} />
                    <span>{tech}</span>
                  </span>
                );
              })}
              {extraCount > 0 && (
                <span className="pg-tech-badge pg-tech-more" title={hiddenTechTitle}>
                  +{extraCount} more
                </span>
              )}
            </div>
          )}

          {/* Compact Uniform Action Row */}
          <div className="pg-card-actions" onClick={(e) => e.stopPropagation()}>
            <div className="pg-card-links-left">
              {project.live_link && (
                <a
                  href={project.live_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pg-btn pg-btn-primary"
                  onClick={() => trackEvent('live_demo_click', project.id, project.title)}
                >
                  <ExternalIcon />
                  <span>Live Demo</span>
                </a>
              )}
              {project.github_link && (
                <a
                  href={project.github_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pg-btn pg-btn-secondary"
                  onClick={() => trackEvent('github_click', project.id, project.title)}
                >
                  <GitHubIcon />
                  <span>Source Code</span>
                </a>
              )}
            </div>

            <Link
              to={getProjectPath(project)}
              className="pg-btn pg-btn-details"
              onClick={() => trackEvent('project_view', project.id, project.title)}
            >
              <span>View Details</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
};

export const FeaturedProjectCard = ({ project, isExplicit = false, onSelect, activeFilter = '' }) => {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [hovered, setHovered] = useState(false);
  const prefersReduced = useReducedMotion();
  const [viewRef, inView] = useInView({ threshold: 0.1 });

  if (!project) return null;

  const techList = parseTechStack(project.tech_stack);
  const maxFeaturedTechs = 5;
  const visibleTechs = techList.slice(0, maxFeaturedTechs);
  const extraCount = Math.max(0, techList.length - maxFeaturedTechs);
  const hiddenTechTitle = extraCount > 0 ? techList.slice(maxFeaturedTechs).join(', ') : '';

  // Extract genuine highlights from real description sentences (no invented claims)
  const sentences = String(project.description || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const leadParagraph = sentences[0] || project.description || '';
  const highlights = Array.isArray(project.features) && project.features.length > 0
    ? project.features.slice(0, 3)
    : sentences.slice(1, 4);

  const handleMouseMove = (e) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 3.2,
      ry: (x - 0.5) * 3.8,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleOpen = () => {
    if (onSelect) onSelect(project);
  };

  return (
    <div
      ref={viewRef}
      className={`pg-card-shell pg-featured-shell ${inView || prefersReduced ? 'is-revealed' : ''}`}
    >
      <article
        ref={cardRef}
        className={`pg-featured-card ${hovered ? 'is-hovered' : ''}`}
        style={{
          '--glow-x': `${tilt.gx}%`,
          '--glow-y': `${tilt.gy}%`,
          transform: prefersReduced
            ? undefined
            : hovered
            ? `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`
            : 'perspective(1200px) rotateX(0deg) rotateY(0deg) translateY(0)',
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={handleMouseLeave}
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpen();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`View featured project ${project.title}`}
      >
        <div className="pg-card-spotlight" aria-hidden="true" />

        {/* Larger Preview Media */}
        <div className="pg-featured-media">
          {project.image_url ? (
            <img
              src={project.image_url}
              alt={`${project.title} showcase`}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="pg-card-media-fallback" aria-hidden="true">
              <span>{'</>'}</span>
            </div>
          )}
          <div className="pg-featured-media-scrim" aria-hidden="true" />
        </div>

        {/* Rich Featured Content */}
        <div className="pg-featured-body">
          <div className="pg-featured-eyebrow">
            <span className="pg-featured-dot" aria-hidden="true" />
            <span>{isExplicit ? 'Featured Project' : 'Spotlight Project'}</span>
          </div>

          <h3 className="pg-featured-title">{project.title}</h3>
          <p className="pg-featured-desc">{leadParagraph}</p>

          {highlights.length > 0 && (
            <ul className="pg-featured-highlights">
              {highlights.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}

          {techList.length > 0 && (
            <div className="pg-card-techs pg-featured-techs" aria-label="Technologies used">
              {visibleTechs.map((tech, i) => {
                const isMatched =
                  activeFilter && tech.toLowerCase().includes(activeFilter.toLowerCase());
                return (
                  <span
                    key={`${tech}-${i}`}
                    className={`pg-tech-badge ${isMatched ? 'is-matched' : ''}`}
                    style={{ '--badge-idx': i }}
                  >
                    <TechIcon name={tech} size={13} />
                    <span>{tech}</span>
                  </span>
                );
              })}
              {extraCount > 0 && (
                <span className="pg-tech-badge pg-tech-more" title={hiddenTechTitle}>
                  +{extraCount} more
                </span>
              )}
            </div>
          )}

          <div className="pg-card-actions pg-featured-actions" onClick={(e) => e.stopPropagation()}>
            <div className="pg-card-links-left">
              {project.live_link && (
                <a
                  href={project.live_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pg-btn pg-btn-primary"
                  onClick={() => trackEvent('live_demo_click', project.id, project.title)}
                >
                  <ExternalIcon />
                  <span>Live Demo</span>
                </a>
              )}
              {project.github_link && (
                <a
                  href={project.github_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pg-btn pg-btn-secondary"
                  onClick={() => trackEvent('github_click', project.id, project.title)}
                >
                  <GitHubIcon />
                  <span>GitHub</span>
                </a>
              )}
            </div>

            <Link
              to={getProjectPath(project)}
              className="pg-btn pg-btn-details"
              onClick={() => trackEvent('project_view', project.id, project.title)}
            >
              <span>View Details</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
};

export default ProjectCard;
