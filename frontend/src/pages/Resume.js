import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { trackEvent } from '../utils/analytics';
import { getProjectPath } from '../utils/slug';
import { usePageMeta } from '../utils/seo';
import './Resume.css';

const CV_FILENAME = 'Firomsa_Abdi_Full_Stack_Developer_CV.pdf';
const API_BASE = (API.defaults.baseURL || 'http://localhost:5000/api').replace(/\/+$/, '');
const RESUME_DOWNLOAD_URL = `${API_BASE}/profile/resume-download`;
const RESUME_INLINE_URL = `${API_BASE}/profile/resume-download?inline=1`;

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(Number(bytes))) return null;
  const b = Number(bytes);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function isDesignSkill(catTitle = '', name = '') {
  return /design|photoshop|illustrator|figma|branding|ui\/ux/i.test(`${catTitle} ${name}`);
}

const Resume = () => {
  const [profile, setProfile] = useState(null);
  const [resumeMeta, setResumeMeta] = useState({ exists: false, format: null, sizeBytes: null, updated_at: null });
  const [skillCategories, setSkillCategories] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  // Viewer controls
  const [viewMode, setViewMode] = useState('pdf'); // 'pdf' | 'ats'
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Download state
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  usePageMeta({
    title: 'My Resume | Firomsa Abdi — Full Stack Developer & Software Engineer',
    description: 'Explore my professional background, technical skills, education, and experience. Preview, print, or download Firomsa Abdi’s CV.',
    path: '/resume',
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [p, m, sk, tl, pr, st] = await Promise.allSettled([
          API.get('/profile'),
          API.get('/profile/resume-meta'),
          API.get('/skills'),
          API.get('/content/timeline'),
          API.get('/projects?limit=4'),
          API.get('/content/settings'),
        ]);

        if (!active) return;

        const profileData = p.status === 'fulfilled' ? (p.value.data.data || null) : null;
        setProfile(profileData);

        if (m.status === 'fulfilled' && m.value.data?.data) {
          const meta = m.value.data.data;
          setResumeMeta(meta);
          if (!meta.exists || !/\.pdf(\?|$)/i.test(meta.resume_link || '')) {
            setViewMode('ats');
          }
        } else if (!profileData?.resume_link || !/\.pdf(\?|$)/i.test(profileData.resume_link)) {
          setViewMode('ats');
        }

        if (sk.status === 'fulfilled') setSkillCategories(sk.value.data.data || []);
        if (tl.status === 'fulfilled') setTimeline(tl.value.data.data || []);
        if (pr.status === 'fulfilled') setProjects(pr.value.data.data || []);
        if (st.status === 'fulfilled') setSettings(st.value.data.data || {});
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  const resumeUrl = resumeMeta.resume_link || profile?.resume_link || '';
  const hasPdf = Boolean(resumeUrl) && /\.pdf(\?|$)/i.test(resumeUrl);
  const hasDocument = Boolean(resumeUrl);
  // Route /uploads/ or PDFs through backend proxy so legacy vercel.app/uploads links work seamlessly
  const isLegacyUploadUrl = /\/uploads\/[^/?#]+$/i.test(resumeUrl);
  const inlineResumeUrl = hasPdf && isLegacyUploadUrl ? RESUME_INLINE_URL : resumeUrl;

  const { techSkills } = useMemo(() => {
    const tech = [];
    skillCategories.forEach((cat) => {
      (cat.skills || []).forEach((s) => {
        if (!isDesignSkill(cat.title, s.name)) tech.push(s.name);
      });
    });
    return { techSkills: tech };
  }, [skillCategories]);

  const educationItems = useMemo(() => timeline.filter((t) => t.type === 'education'), [timeline]);
  const experienceItems = useMemo(
    () => timeline.filter((t) => t.type === 'experience' || t.type === 'freelance'),
    [timeline]
  );

  const email = settings.contact_email || 'naniabdi2504@gmail.com';
  const phone = settings.contact_phone || '+251925045213';
  const location = settings.contact_location || 'Ethiopia, DD';

  const formattedSize = formatBytes(resumeMeta.sizeBytes);
  const formattedDate = formatDate(resumeMeta.updated_at || profile?.updated_at);

  const pdfViewerSrc = useMemo(() => {
    if (!hasPdf) return '';
    const base = inlineResumeUrl.split('#')[0];
    const hash = `#page=${page}&zoom=${zoom}&toolbar=0&navpanes=0&scrollbar=1`;
    return `${base}${hash}`;
  }, [hasPdf, inlineResumeUrl, page, zoom]);

  const handleDownloadPdf = async () => {
    if (!hasDocument || downloading) return;
    setDownloadError('');
    setDownloading(true);
    trackEvent('resume_download', null, CV_FILENAME);

    try {
      // Download via our own CORS-enabled backend endpoint with Content-Disposition: attachment
      // Works for both local /uploads/ PDFs (including legacy URLs) and cloud URLs (Cloudinary, etc.)
      const response = await fetch(RESUME_DOWNLOAD_URL, { mode: 'cors' });
      if (!response.ok) {
        let serverMsg = '';
        try {
          const errJson = await response.json();
          serverMsg = errJson?.message || '';
        } catch {}
        throw new Error(serverMsg || `Download failed (HTTP ${response.status}).`);
      }
      const blob = await response.blob();
      if (!blob || blob.size === 0) {
        throw new Error('The resume file appears to be empty.');
      }

      const objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = CV_FILENAME;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2500);
    } catch (err) {
      console.error('[Resume] Direct download failed:', err.message);
      setDownloadError(
        err.message ||
          'Unable to download the resume PDF right now. Please try again or use "View Full Resume".'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleZoomOut = () => setZoom((z) => Math.max(60, z - 15));
  const handleZoomIn = () => setZoom((z) => Math.min(180, z + 15));
  const handleZoomReset = () => setZoom(100);

  const renderAtsSheet = () => (
    <article
      className="cv-paper"
      style={viewMode === 'ats' ? { transform: `scale(${zoom / 100})`, transformOrigin: 'top center' } : undefined}
      aria-label="Structured ATS-friendly CV preview"
    >
      <header className="cv-paper-header">
        <div>
          <h2>{profile?.name || 'Firomsa Abdi'}</h2>
          <p className="cv-paper-role">{profile?.title || 'Full Stack Developer & Software Engineer'}</p>
        </div>
        <div className="cv-paper-contact">
          <a href={`mailto:${email}`}>{email}</a>
          <span>{phone}</span>
          <span>{location}</span>
          {settings.social_github && (
            <a href={settings.social_github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
          {settings.social_linkedin && (
            <a href={settings.social_linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          )}
        </div>
      </header>

      <section className="cv-paper-section">
        <h3>Professional Summary</h3>
        <p>
          {profile?.bio ||
            'Full Stack Developer and Software Engineer building responsive web applications, structured REST APIs, and scalable relational database systems.'}
        </p>
      </section>

      {techSkills.length > 0 && (
        <section className="cv-paper-section">
          <h3>Skills</h3>
          <div className="cv-skill-row">
            <strong>Technical Skills:</strong> <span>{techSkills.join(', ')}</span>
          </div>
        </section>
      )}

      {experienceItems.length > 0 && (
        <section className="cv-paper-section">
          <h3>Experience</h3>
          {experienceItems.map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{item.title}</strong>
                {item.period && <span>{item.period}</span>}
              </div>
              {item.organization && <div className="cv-entry-org">{item.organization}</div>}
              {item.description && <p>{item.description}</p>}
            </div>
          ))}
        </section>
      )}

      {educationItems.length > 0 && (
        <section className="cv-paper-section">
          <h3>Education</h3>
          {educationItems.map((item) => (
            <div key={item.id} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{item.title}</strong>
                {item.period && <span>{item.period}</span>}
              </div>
              {item.organization && <div className="cv-entry-org">{item.organization}</div>}
              {item.description && <p>{item.description}</p>}
            </div>
          ))}
        </section>
      )}

      {projects.length > 0 && (
        <section className="cv-paper-section">
          <h3>Selected Projects</h3>
          {projects.slice(0, 4).map((proj) => (
            <div key={proj.id} className="cv-entry">
              <div className="cv-entry-head">
                <strong>{proj.title}</strong>
                {proj.tech_stack && <span className="cv-entry-tech">{proj.tech_stack}</span>}
              </div>
              {proj.description && <p>{proj.description}</p>}
            </div>
          ))}
        </section>
      )}

      {!loading && !hasPdf && experienceItems.length === 0 && educationItems.length === 0 && (
        <p className="cv-sync-note">
          Upload your official PDF resume or add Education &amp; Experience entries from the Admin Dashboard to populate every section automatically.
        </p>
      )}
    </article>
  );

  return (
    <div className="res-page">
      <div className="pg-container">
        {/* Clean Page Header */}
        <header className="res-header no-print">
          <nav className="res-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">← Back to Portfolio</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Resume</span>
          </nav>

          <div className="res-title-row">
            <div>
              <span className="res-identity-badge">Full Stack Developer &amp; Software Engineer</span>
              <h1>My Resume</h1>
              <p className="res-subtitle">
                Explore my professional background, technical skills, education, and experience.
              </p>
            </div>
          </div>
        </header>

        {/* Two-Column Desktop Layout (Preview Left | Actions & Career Summary Right) */}
        <div className="res-layout">
          {/* LEFT: Document Preview Stage */}
          <section className="res-preview-col" aria-label="Resume document preview">
            <div className="res-toolbar no-print">
              <div className="res-toolbar-group">
                {hasPdf && (
                  <div className="res-mode-switch" role="tablist" aria-label="Preview mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'pdf'}
                      className={viewMode === 'pdf' ? 'is-active' : ''}
                      onClick={() => setViewMode('pdf')}
                    >
                      PDF File
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'ats'}
                      className={viewMode === 'ats' ? 'is-active' : ''}
                      onClick={() => setViewMode('ats')}
                    >
                      ATS Sheet
                    </button>
                  </div>
                )}

                {hasPdf && viewMode === 'pdf' && (
                  <div className="res-page-nav" aria-label="PDF page navigation">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      aria-label="Previous page"
                    >
                      ‹
                    </button>
                    <span>Page {page}</span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => p + 1)}
                      aria-label="Next page"
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>

              <div className="res-toolbar-group">
                <div className="res-zoom-controls" aria-label="Zoom controls">
                  <button type="button" onClick={handleZoomOut} disabled={zoom <= 60} aria-label="Zoom out">
                    −
                  </button>
                  <button type="button" className="res-zoom-readout" onClick={handleZoomReset} title="Reset zoom">
                    {zoom}%
                  </button>
                  <button type="button" onClick={handleZoomIn} disabled={zoom >= 180} aria-label="Zoom in">
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="res-tool-btn"
                  onClick={() => setIsFullscreen(true)}
                  title="Full-screen preview"
                  aria-label="Open full-screen preview"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="res-tool-btn"
                  onClick={() => window.print()}
                  title="Print resume"
                  aria-label="Print resume"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="res-stage">
              {loading ? (
                <div className="res-loading-box">Loading resume preview...</div>
              ) : hasPdf && viewMode === 'pdf' ? (
                <div className="res-pdf-paper">
                  <iframe
                    key={`${page}-${zoom}`}
                    src={pdfViewerSrc}
                    title="Firomsa Abdi CV Document Preview"
                    className="res-pdf-frame"
                  />
                </div>
              ) : (
                renderAtsSheet()
              )}
            </div>
          </section>

          {/* RIGHT: Sticky Actions, Document Info & Career Summary Sidebar */}
          <aside className="res-sidebar no-print">
            {/* Actions Panel */}
            <div className="res-panel">
              <h2 className="res-panel-title">Resume Actions</h2>

              <div className="res-panel-actions">
                {hasDocument ? (
                  <button
                    type="button"
                    className="res-btn res-btn-primary"
                    onClick={handleDownloadPdf}
                    disabled={downloading}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                    </svg>
                    <span>{downloading ? 'Preparing PDF...' : 'Download PDF'}</span>
                  </button>
                ) : (
                  <p className="res-no-doc-note">
                    No uploaded PDF CV is currently published. You can still print or review the ATS-formatted summary.
                  </p>
                )}

                {hasDocument ? (
                  <a
                    href={inlineResumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="res-btn res-btn-secondary"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                    </svg>
                    <span>View Full Resume</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    className="res-btn res-btn-secondary"
                    onClick={() => setIsFullscreen(true)}
                  >
                    <span>View Full Resume</span>
                  </button>
                )}

                <button
                  type="button"
                  className="res-btn res-btn-secondary"
                  onClick={() => window.print()}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 6 2 18 2 18 9" />
                    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                    <rect x="6" y="14" width="12" height="8" />
                  </svg>
                  <span>Print Resume</span>
                </button>
              </div>

              {downloadError && (
                <div className="res-error-banner" role="alert">
                  {downloadError}
                </div>
              )}

              {/* Real Document Metadata */}
              <dl className="res-meta-list">
                <div>
                  <dt>Format</dt>
                  <dd>{hasPdf ? 'PDF Document (A4)' : 'ATS Summary Sheet (A4)'}</dd>
                </div>
                {hasDocument && formattedSize && (
                  <div>
                    <dt>File Size</dt>
                    <dd>{formattedSize}</dd>
                  </div>
                )}
                {formattedDate && (
                  <div>
                    <dt>Last Updated</dt>
                    <dd>{formattedDate}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Concise Verified Career Summary */}
            <div className="res-panel">
              <h2 className="res-panel-title">Career Snapshot</h2>
              <p className="res-snap-role">{profile?.title || 'Full Stack Developer & Software Engineer'}</p>
              <p className="res-snap-bio">
                {profile?.bio ||
                  'Building modern full-stack web applications from front to back with clean architecture, reliable APIs, and relational databases.'}
              </p>

              {techSkills.length > 0 && (
                <div className="res-snap-block">
                  <h3>Technical Skills</h3>
                  <div className="res-snap-tags">
                    {techSkills.slice(0, 10).map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {educationItems.length > 0 && (
                <div className="res-snap-block">
                  <h3>Education</h3>
                  <ul className="res-snap-list">
                    {educationItems.slice(0, 3).map((e) => (
                      <li key={e.id}>
                        <strong>{e.title}</strong>
                        {e.organization && <span>{e.organization}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {experienceItems.length > 0 && (
                <div className="res-snap-block">
                  <h3>Experience</h3>
                  <ul className="res-snap-list">
                    {experienceItems.slice(0, 3).map((e) => (
                      <li key={e.id}>
                        <strong>{e.title}</strong>
                        {e.organization && <span>{e.organization}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {projects.length > 0 && (
                <div className="res-snap-block">
                  <h3>Selected Projects</h3>
                  <ul className="res-snap-list">
                    {projects.slice(0, 3).map((p) => (
                      <li key={p.id}>
                        <Link to={getProjectPath(p)}>{p.title} →</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Quick Navigation */}
            <div className="res-panel res-nav-panel">
              <Link to="/" className="res-nav-link">← Back to Portfolio</Link>
              <Link to="/projects" className="res-nav-link">View Projects →</Link>
              <Link to="/contact" className="res-nav-link">Contact Me →</Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Full-Screen Preview Modal */}
      {isFullscreen && (
        <div
          className="res-fullscreen-backdrop no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen resume preview"
          onClick={() => setIsFullscreen(false)}
        >
          <div className="res-fullscreen-bar" onClick={(e) => e.stopPropagation()}>
            <span>{profile?.name || 'Firomsa Abdi'} — {CV_FILENAME}</span>
            <div className="res-fullscreen-actions">
              {hasDocument && (
                <button
                  type="button"
                  className="res-btn res-btn-primary res-btn-compact"
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                >
                  {downloading ? 'Preparing...' : 'Download PDF'}
                </button>
              )}
              <button
                type="button"
                className="res-tool-btn"
                onClick={() => setIsFullscreen(false)}
                aria-label="Close full-screen preview"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="res-fullscreen-body" onClick={(e) => e.stopPropagation()}>
            {hasPdf && viewMode === 'pdf' ? (
              <iframe
                src={pdfViewerSrc}
                title="Full-screen CV preview"
                className="res-fullscreen-frame"
              />
            ) : (
              <div className="res-fullscreen-ats">{renderAtsSheet()}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Resume;
