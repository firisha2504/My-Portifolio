import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import API from '../utils/api';
import { TechIcon } from '../utils/techIcons';
import { getProjectPath, parseListField } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import { usePageMeta } from '../utils/seo';
import ProjectReactions from '../components/ProjectReactions';
import './ProjectDetail.css';

const ProjectDetail = () => {
  const { slug } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await API.get(`/projects/${encodeURIComponent(slug)}`);
        if (!active) return;
        setProject(data.data);
        trackEvent('project_view', data.data.id, data.data.title);
      } catch (err) {
        if (!active) return;
        setError(err.response?.status === 404 ? 'Project not found.' : 'Unable to load project details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return () => {
      active = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => {
    if (!project) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: project.title,
      description: project.seo_description || project.description,
      url: `https://firo-portifolio.vercel.app${getProjectPath(project)}`,
      codeRepository: project.github_link || undefined,
      author: {
        '@type': 'Person',
        name: 'Firomsa Abdi',
      },
    };
  }, [project]);

  usePageMeta({
    title: project ? `${project.seo_title || project.title} | Firomsa Abdi` : 'Project Case Study | Firomsa Abdi',
    description: project ? (project.seo_description || project.description) : undefined,
    image: project?.image_url || undefined,
    path: project ? getProjectPath(project) : `/projects/${slug}`,
    jsonLd,
  });

  useEffect(() => {
    if (!lightboxSrc) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxSrc('');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxSrc]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  if (loading) {
    return (
      <div className="pd-page">
        <div className="pg-container">
          <div className="pd-state">Loading case study...</div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="pd-page">
        <div className="pg-container">
          <div className="pd-state">
            <h1>{error || 'Project Not Found'}</h1>
            <p>The project case study you requested could not be found.</p>
            <Link to="/projects" className="pg-btn pg-btn-primary">
              ← Back to Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const techList = parseListField(project.tech_stack);
  const featuresList = parseListField(project.features);
  const screenshotList = Array.from(
    new Set([project.image_url, ...parseListField(project.screenshots)].filter(Boolean))
  );

  return (
    <article className="pd-page">
      <div className="pg-container">
        {/* Top Navigation Bar */}
        <div className="pd-topbar">
          <Link to="/projects" className="pd-back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            <span>All Projects</span>
          </Link>

          <button type="button" className="pd-share-btn" onClick={handleCopyShareLink}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span>{copied ? 'Link Copied!' : 'Share URL'}</span>
          </button>
        </div>

        {/* Hero Header */}
        <header className="pd-hero">
          <div className="pd-hero-meta">
            <span className="section-badge">
              {project.is_featured ? 'Featured Case Study' : 'Case Study'}
            </span>
            {project.role && <span className="pd-role-pill">Role: {project.role}</span>}
          </div>

          <h1 className="pd-title">{project.title}</h1>
          <p className="pd-overview">{project.description}</p>

          <div className="pd-hero-actions">
            {project.live_link && (
              <a
                href={project.live_link}
                target="_blank"
                rel="noopener noreferrer"
                className="pd-cta pd-cta-primary"
                onClick={() => trackEvent('live_demo_click', project.id, project.title)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                </svg>
                <span>Open Live Demo</span>
              </a>
            )}
            {project.github_link && (
              <a
                href={project.github_link}
                target="_blank"
                rel="noopener noreferrer"
                className="pd-cta pd-cta-secondary"
                onClick={() => trackEvent('github_click', project.id, project.title)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
                <span>Source Code</span>
              </a>
            )}
          </div>
        </header>

        {/* Primary Screenshot */}
        {screenshotList.length > 0 && (
          <div className="pd-cover" onClick={() => setLightboxSrc(screenshotList[0])}>
            <img src={screenshotList[0]} alt={`${project.title} preview`} />
            <span className="pd-zoom-hint">Click to enlarge</span>
          </div>
        )}

        {/* Case Study Details Grid (only renders sections that have real data) */}
        <div className="pd-sections">
          {project.problem && (
            <section className="pd-card">
              <h2>Problem Solved</h2>
              <p>{project.problem}</p>
            </section>
          )}

          {project.solution && (
            <section className="pd-card">
              <h2>Solution Approach</h2>
              <p>{project.solution}</p>
            </section>
          )}

          {featuresList.length > 0 && (
            <section className="pd-card">
              <h2>Main Features</h2>
              <ul className="pd-list">
                {featuresList.map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            </section>
          )}

          {project.architecture && (
            <section className="pd-card">
              <h2>Architecture &amp; Database</h2>
              <p>{project.architecture}</p>
            </section>
          )}

          {project.challenges && (
            <section className="pd-card">
              <h2>Technical Challenges &amp; Solutions</h2>
              <p>{project.challenges}</p>
            </section>
          )}

          {techList.length > 0 && (
            <section className="pd-card">
              <h2>Technology Stack</h2>
              <div className="pd-tech-grid">
                {techList.map((tech, i) => (
                  <Link
                    key={i}
                    to={`/projects?tech=${encodeURIComponent(tech)}`}
                    className="pd-tech-chip"
                  >
                    <TechIcon name={tech} size={17} />
                    <span>{tech}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Additional Screenshots */}
        {screenshotList.length > 1 && (
          <section className="pd-gallery-section">
            <h2>Additional Screenshots</h2>
            <div className="pd-gallery">
              {screenshotList.slice(1).map((src, i) => (
                <button
                  key={i}
                  type="button"
                  className="pd-gallery-item"
                  onClick={() => setLightboxSrc(src)}
                >
                  <img src={src} alt={`${project.title} screenshot ${i + 2}`} loading="lazy" />
                </button>
              ))}
            </div>
          </section>
        )}

        <ProjectReactions
          projectId={project.id}
          projectTitle={project.title}
          initialReactions={project.reactions}
          initialViewerReaction={project.viewer_reaction}
          variant="full"
        />

        <footer className="pd-footer">
          <p>Interested in building something similar?</p>
          <Link
            to={`/contact?service=${encodeURIComponent(`Inquiry about ${project.title}`)}`}
            className="pd-cta pd-cta-primary"
          >
            Start a Conversation →
          </Link>
        </footer>
      </div>

      {/* Screenshot Lightbox */}
      {lightboxSrc && (
        <div
          className="pd-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc('')}
        >
          <button
            type="button"
            className="pd-lightbox-close"
            aria-label="Close image"
            onClick={() => setLightboxSrc('')}
          >
            ✕
          </button>
          <img
            src={lightboxSrc}
            alt="Enlarged project screenshot"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </article>
  );
};

export default ProjectDetail;
