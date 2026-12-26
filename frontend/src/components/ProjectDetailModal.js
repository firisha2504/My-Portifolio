import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { TechIcon } from '../utils/techIcons';
import { getProjectPath } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import ProjectReactions from './ProjectReactions';
import './ProjectDetailModal.css';

const ProjectDetailModal = ({ project, onClose, onReactionUpdate }) => {
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const techList = (project.tech_stack || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  // Extract genuine sentences from the real description only — never fabricate details
  const sentences = (project.description || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const overviewText = sentences[0] || project.description || '';
  const extraSentences = sentences.slice(1);
  const purposeText = project.purpose || project.problem || '';
  const screenshots = Array.isArray(project.screenshots) && project.screenshots.length > 0
    ? project.screenshots
    : project.image_url
    ? [project.image_url]
    : [];

  return (
    <div
      className="project-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <div
        className="project-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="project-modal-topbar">
          <button
            type="button"
            className="project-modal-back"
            onClick={onClose}
            aria-label="Back to projects"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            <span>Back to Projects</span>
          </button>

          <button
            type="button"
            className="project-modal-close"
            onClick={onClose}
            aria-label="Close project details"
          >
            ✕
          </button>
        </div>

        {/* Project Screenshot */}
        <div className="project-modal-media">
          {screenshots.length > 0 ? (
            <img src={screenshots[0]} alt={`${project.title} screenshot`} loading="lazy" />
          ) : (
            <div className="project-modal-media-placeholder" aria-hidden="true">
              <span>{'</>'}</span>
            </div>
          )}
        </div>

        <div className="project-modal-body">
          <div className="project-modal-header">
            <span className="project-modal-badge">
              {project.is_featured || project.featured ? 'Featured Project' : 'Project Details'}
            </span>
            <h2 id="project-modal-title">{project.title}</h2>
          </div>

          {/* Overview */}
          {overviewText && (
            <section className="project-modal-section">
              <h3>Overview</h3>
              <p>{overviewText}</p>
            </section>
          )}

          {/* Main Purpose & Features (only rendered when real data exists) */}
          {(purposeText || project.features || extraSentences.length > 0) && (
            <div className="project-modal-grid">
              {purposeText && (
                <section className="project-modal-section card-tint">
                  <h3>Main Purpose</h3>
                  <p>{purposeText}</p>
                </section>
              )}

              {(project.features || extraSentences.length > 0) && (
                <section className="project-modal-section card-tint">
                  <h3>Features &amp; Highlights</h3>
                  {Array.isArray(project.features) ? (
                    <ul className="project-modal-list">
                      {project.features.map((feat, i) => (
                        <li key={i}>{feat}</li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="project-modal-list">
                      {extraSentences.map((sentence, i) => (
                        <li key={i}>{sentence}</li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          )}

          {/* Additional Screenshots gallery (only when multiple exist) */}
          {screenshots.length > 1 && (
            <section className="project-modal-section">
              <h3>Screenshots</h3>
              <div className="project-modal-gallery">
                {screenshots.slice(1).map((src, i) => (
                  <img key={i} src={src} alt={`${project.title} screenshot ${i + 2}`} loading="lazy" />
                ))}
              </div>
            </section>
          )}

          {/* Technologies */}
          {techList.length > 0 && (
            <section className="project-modal-section">
              <h3>Technologies</h3>
              <div className="project-modal-techs">
                {techList.map((tech, i) => (
                  <span key={i} className="modal-tech-chip">
                    <TechIcon name={tech} size={16} />
                    <span>{tech}</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Project Reactions */}
          <section className="project-modal-section">
            <ProjectReactions
              projectId={project.id}
              projectTitle={project.title}
              initialReactions={project.reactions}
              initialViewerReaction={project.viewer_reaction}
              variant="full"
              onUpdate={onReactionUpdate}
            />
          </section>

          {/* Repository, Live Demo & Shareable Case Study Links */}
          <div className="project-modal-actions">
            <Link
              to={getProjectPath(project)}
              className="modal-action-btn primary"
              onClick={() => {
                trackEvent('project_view', project.id, project.title);
                onClose();
              }}
            >
              <span>Full Case Study →</span>
            </Link>
            {project.live_link && (
              <a
                href={project.live_link}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-action-btn secondary"
                onClick={() => trackEvent('live_demo_click', project.id, project.title)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                </svg>
                <span>Live Demo</span>
              </a>
            )}
            {project.github_link && (
              <a
                href={project.github_link}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-action-btn secondary"
                onClick={() => trackEvent('github_click', project.id, project.title)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                <span>GitHub Repository</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailModal;
