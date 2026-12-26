import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { matchesTechFilter } from '../utils/techIcons';
import { availabilityMeta } from '../utils/slug';
import { usePageMeta } from '../utils/seo';
import FSLogo from '../components/FSLogo';
import SkillsMatrix from '../components/SkillsMatrix';
import ServicesSection from '../components/ServicesSection';
import TimelineSection from '../components/TimelineSection';
import TestimonialsSection from '../components/TestimonialsSection';
import ProjectCard, {
  FeaturedProjectCard,
  ProjectListItem,
  ProjectViewToggle,
  useProjectViewMode,
  selectFeaturedProject,
} from '../components/ProjectCard';
import ProjectDetailModal from '../components/ProjectDetailModal';
import GitHubShowcase from '../components/GitHubShowcase';
import './Home.css';

const NAME = 'Firomsa Abdi';

const DEFAULT_HERO_SUMMARY =
  'I build fast, maintainable web applications from front to back — pairing clean React interfaces with reliable Node.js APIs and relational databases.';

const DEFAULT_ABOUT_BIO =
  "I'm Firomsa Abdi, a full-stack developer focused on practical software engineering. I enjoy turning complex requirements into clean interfaces, structured backend services, and well-modeled databases that hold up in production.";

const STRENGTHS = [
  {
    title: 'Full-Stack Architecture',
    desc: 'End-to-end delivery across React UIs, REST APIs, and SQL databases.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
  },
  {
    title: 'Problem Solver',
    desc: 'Breaks ambiguous ideas into clear, testable engineering steps.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" />
      </svg>
    ),
  },
  {
    title: 'Fast Learner',
    desc: 'Adapts quickly to new frameworks, patterns, and team workflows.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    title: 'Detail Oriented',
    desc: 'Values readable code, security fundamentals, and responsive UI.',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
];

const Home = ({ onDetectPython, siteSettings = {} }) => {
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [services, setServices] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [contactStatus, setContactStatus] = useState(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const [selectedTech, setSelectedTech] = useState('');
  const [activeProject, setActiveProject] = useState(null);
  const [viewMode, setViewMode] = useProjectViewMode('grid');

  usePageMeta({
    title: siteSettings.seo_title || 'Firomsa Abdi | Full Stack Developer & Software Engineer',
    description: siteSettings.seo_description || undefined,
    image: siteSettings.seo_og_image || undefined,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profile?.name || NAME,
      jobTitle: profile?.title || 'Full Stack Developer & Software Engineer',
      url: 'https://firo-portifolio.vercel.app/',
    },
  });

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAllData = async () => {
    try {
      const [profileRes, projectsRes, skillsRes, servicesRes, timelineRes] = await Promise.allSettled([
        API.get('/profile'),
        API.get('/projects?limit=12'),
        API.get('/skills'),
        API.get('/content/services'),
        API.get('/content/timeline'),
      ]);

      if (profileRes.status === 'fulfilled') setProfile(profileRes.value.data.data || null);
      const fetchedProjects = projectsRes.status === 'fulfilled' ? (projectsRes.value.data.data || []) : [];
      setProjects(fetchedProjects);

      const skillCategories = skillsRes.status === 'fulfilled' ? (skillsRes.value.data.data || []) : [];
      const flatSkills = skillCategories.flatMap((category) =>
        (category.skills || []).map((skill) => ({
          ...skill,
          icon: category.icon,
          category: category.title,
        }))
      );
      setSkills(flatSkills);

      if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data.data || []);
      if (timelineRes.status === 'fulfilled') setTimeline(timelineRes.value.data.data || []);

      if (onDetectPython) {
        const foundPython =
          flatSkills.some((s) => /python/i.test(s.name || '')) ||
          fetchedProjects.some((p) => /python/i.test(`${p.tech_stack || ''} ${p.description || ''}`));
        onDetectPython(foundPython);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  // Show a crisp, balanced selection on Home (1 Featured + 3 Grid cards = 4 total)
  const filteredProjects = useMemo(() => {
    if (!selectedTech) return projects.slice(0, 4);
    return projects.filter((p) => matchesTechFilter(p, selectedTech));
  }, [projects, selectedTech]);

  const { featured: featuredProject, isExplicit: isExplicitFeatured } = useMemo(() => {
    if (selectedTech) return { featured: null, isExplicit: false };
    return selectFeaturedProject(filteredProjects);
  }, [filteredProjects, selectedTech]);

  const galleryProjects = useMemo(() => {
    if (!featuredProject) return filteredProjects;
    return filteredProjects.filter((p) => p.id !== featuredProject.id);
  }, [filteredProjects, featuredProject]);

  // Real counts derived strictly from loaded API data (no hardcoded fake stats)
  const uniqueTechCount = useMemo(() => {
    const set = new Set();
    skills.forEach((s) => {
      if (s?.name) set.add(s.name.trim().toLowerCase());
    });
    projects.forEach((p) => {
      (p.tech_stack || '')
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .forEach((t) => set.add(t));
    });
    return set.size;
  }, [skills, projects]);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (contactLoading) return;

    if (!contactForm.name.trim()) {
      setContactStatus({ type: 'error', message: 'Please enter your full name.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    if (contactForm.message.trim().length < 10) {
      setContactStatus({ type: 'error', message: 'Message must be at least 10 characters long.' });
      return;
    }

    setContactLoading(true);
    setContactStatus(null);
    try {
      const { data } = await API.post('/contacts', contactForm);
      setContactStatus({
        type: 'success',
        message: data?.message || 'Thank you! I will get back to you soon.',
      });
      setContactForm({ name: '', email: '', subject: '', message: '', website: '' });
    } catch (error) {
      const errorMessage =
        error.response?.data?.errors?.[0]?.msg ||
        error.response?.data?.message ||
        'Failed to send message. Please try again.';
      setContactStatus({ type: 'error', message: errorMessage });
    } finally {
      setContactLoading(false);
    }
  };

  const handleReactionUpdate = ({ project_id, reactions, viewer_reaction }) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === project_id ? { ...p, reactions, viewer_reaction } : p))
    );
    setActiveProject((prev) =>
      prev && prev.id === project_id ? { ...prev, reactions, viewer_reaction } : prev
    );
  };

  const handleRequestService = (serviceTitle) => {
    setContactForm((prev) => ({ ...prev, subject: serviceTitle }));
    const contactEl = document.getElementById('contact');
    if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const email = siteSettings.contact_email || 'naniabdi2504@gmail.com';
  const phone = siteSettings.contact_phone || '+251925045213';
  const location = siteSettings.contact_location || 'Ethiopia, DD';

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch (_) {}
  };

  const avail = availabilityMeta(siteSettings.availability_status);
  const roleTitle = profile?.title || 'Full Stack Developer & Software Engineer';
  const hasSocials =
    Boolean(siteSettings.social_github) ||
    Boolean(siteSettings.social_linkedin) ||
    Boolean(siteSettings.social_twitter);

  const aboutParagraphs = useMemo(() => {
    const raw = (profile?.bio || DEFAULT_ABOUT_BIO).trim();
    return raw
      .split(/\r?\n\s*\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [profile]);

  return (
    <div className="home-page">
      {/* ===== 1. HERO (Identity, concise value prop, CTAs, portrait & real-data strip) ===== */}
      <section id="hero" className="hero-section">
        <div className="container">
          <div className="hero-bento">
            <div className="hero-main-card">
              <div className={`hero-availability tone-${avail.tone}`}>
                <span className="hero-status-dot" aria-hidden="true" />
                <span>{avail.label}</span>
              </div>

              <h1 className="hero-heading">{profile?.name || NAME}</h1>
              <p className="hero-role">{roleTitle}</p>
              <p className="hero-summary">{DEFAULT_HERO_SUMMARY}</p>

              <div className="hero-actions">
                <a href="#projects" className="btn-primary">
                  <span>View Projects</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
                <a href="#contact" className="btn-secondary">
                  Contact Me
                </a>
                <Link to="/resume" className="hero-text-link">
                  Resume ↗
                </Link>
              </div>

              {hasSocials && (
                <div className="hero-socials" aria-label="Social profiles">
                  {siteSettings.social_github && (
                    <a href={siteSettings.social_github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                      </svg>
                    </a>
                  )}
                  {siteSettings.social_linkedin && (
                    <a href={siteSettings.social_linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                      </svg>
                    </a>
                  )}
                  {siteSettings.social_twitter && (
                    <a href={siteSettings.social_twitter} target="_blank" rel="noopener noreferrer" aria-label="X / Twitter">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="hero-portrait-card">
              {profile?.profile_image ? (
                <img
                  src={profile.profile_image}
                  alt={profile.name || NAME}
                  className="hero-portrait-img"
                  loading="eager"
                />
              ) : (
                <div className="hero-portrait-placeholder" aria-label={profile?.name || NAME}>
                  <FSLogo size={72} />
                  <span>{profile?.name || NAME}</span>
                  <small>Software Engineer</small>
                </div>
              )}
            </div>
          </div>

          {/* Hairline real-data facts bar (zero invented metrics) */}
          <div className="hero-facts" aria-label="Portfolio highlights">
            <div className="hero-fact">
              <span className="hero-fact-value">{loadingProjects ? '—' : projects.length}</span>
              <span className="hero-fact-label">Published Projects</span>
            </div>
            <div className="hero-fact">
              <span className="hero-fact-value">{loadingProjects ? '—' : uniqueTechCount}</span>
              <span className="hero-fact-label">Core Technologies</span>
            </div>
            <div className="hero-fact">
              <span className="hero-fact-value">{location}</span>
              <span className="hero-fact-label">Base Location</span>
            </div>
            <div className="hero-fact">
              <span className="hero-fact-value hero-fact-status">{avail.label}</span>
              <span className="hero-fact-label">Current Status</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 2. ABOUT SNAPSHOT & TECH STACK (No duplicate portrait or bio card) ===== */}
      <section id="about" className="home-section home-section-alt">
        <div className="container">
          <div className="home-section-head">
            <div>
              <span className="section-badge">About</span>
              <h2>Engineering Approach</h2>
            </div>
            <Link to="/about" className="home-section-link">
              Full profile →
            </Link>
          </div>

          <div className="about-snapshot-grid">
            <div className="about-bio-panel">
              {aboutParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="strengths-bento">
              {STRENGTHS.map((item) => (
                <article key={item.title} className="strength-cell">
                  <div className="strength-icon" aria-hidden="true">
                    {item.icon}
                  </div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <SkillsMatrix
            skills={skills}
            projects={projects}
            onSelectTech={(tech) => {
              setSelectedTech(selectedTech === tech ? '' : tech);
              const projEl = document.getElementById('projects');
              if (projEl) projEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </div>
      </section>

      {/* ===== 3. EXPERIENCE & EDUCATION (renders when real items exist) ===== */}
      <TimelineSection items={timeline} />

      {/* ===== 4. SERVICES (renders when real services are published) ===== */}
      <ServicesSection services={services} onRequestService={handleRequestService} />

      {/* ===== 5. SELECTED PROJECTS (Featured spotlight + crisp 3-card row) ===== */}
      <section id="projects" className="home-section">
        <div className="pg-container">
          <div className="home-section-head">
            <div>
              <span className="section-badge">Selected Work</span>
              <h2>Featured Projects</h2>
              <p>Production web applications and APIs built with clean architecture and modern tooling.</p>
            </div>
            <Link to="/projects" className="home-section-link">
              View all projects →
            </Link>
          </div>

          {selectedTech && (
            <div className="active-filter-banner" role="status">
              <span>
                Filtering by <strong>{selectedTech}</strong> ({filteredProjects.length}{' '}
                {filteredProjects.length === 1 ? 'project' : 'projects'})
              </span>
              <button
                type="button"
                className="clear-filter-btn"
                onClick={() => setSelectedTech('')}
              >
                Clear ✕
              </button>
            </div>
          )}

          {loadingProjects ? (
            <p className="pg-empty">Loading projects...</p>
          ) : filteredProjects.length === 0 ? (
            <p className="pg-empty">
              {selectedTech
                ? `No loaded projects matched "${selectedTech}".`
                : 'No projects available yet.'}
            </p>
          ) : (
            <>
              <div className="pg-view-bar">
                <span className="pg-view-count">
                  Showing {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}
                  {!selectedTech && projects.length > filteredProjects.length
                    ? ` of ${projects.length}`
                    : ''}
                </span>
                <ProjectViewToggle value={viewMode} onChange={setViewMode} />
              </div>

              {viewMode === 'grid' && featuredProject && (
                <FeaturedProjectCard
                  project={featuredProject}
                  isExplicit={isExplicitFeatured}
                  onSelect={setActiveProject}
                  onReactionUpdate={handleReactionUpdate}
                  activeFilter={selectedTech}
                />
              )}

              {viewMode === 'grid' ? (
                galleryProjects.length > 0 && (
                  <div className="pg-grid">
                    {galleryProjects.map((project, index) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        index={index}
                        onSelect={setActiveProject}
                        onReactionUpdate={handleReactionUpdate}
                        activeFilter={selectedTech}
                      />
                    ))}
                  </div>
                )
              ) : (
                <div className="pg-list">
                  {filteredProjects.map((project) => (
                    <ProjectListItem
                      key={project.id}
                      project={project}
                      onSelect={setActiveProject}
                      onReactionUpdate={handleReactionUpdate}
                      activeFilter={selectedTech}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ===== 6. GITHUB ACTIVITY & 3 LATEST REPOS (compact mode, no filter clutter) ===== */}
      <GitHubShowcase id="github" limit={3} compact showViewAllPageLink />

      {/* ===== 7. TESTIMONIALS & REACTIONS ===== */}
      <TestimonialsSection />

      {/* ===== 8. COMPACT TWO-COLUMN CONTACT ===== */}
      <section id="contact" className="home-section home-section-alt home-contact-section">
        <div className="container">
          <div className="home-contact-grid">
            <div className="home-contact-info">
              <span className="section-badge">Contact</span>
              <h2>Let's work together</h2>
              <p className="home-contact-lead">
                Have a project, role, or engineering challenge in mind? Send a message or reach out directly.
              </p>

              <div className="home-contact-list">
                <div className="home-contact-row">
                  <div className="home-contact-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div className="home-contact-meta">
                    <span className="home-contact-label">Email</span>
                    <a href={`mailto:${email}`}>{email}</a>
                  </div>
                  <button
                    type="button"
                    className="home-copy-btn"
                    onClick={handleCopyEmail}
                  >
                    {emailCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {phone && (
                  <div className="home-contact-row">
                    <div className="home-contact-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </div>
                    <div className="home-contact-meta">
                      <span className="home-contact-label">Phone</span>
                      <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
                    </div>
                  </div>
                )}

                {location && (
                  <div className="home-contact-row">
                    <div className="home-contact-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                    </div>
                    <div className="home-contact-meta">
                      <span className="home-contact-label">Location</span>
                      <span>{location}</span>
                    </div>
                  </div>
                )}
              </div>

              <Link to="/contact" className="home-section-link home-contact-page-link">
                Open dedicated contact page →
              </Link>
            </div>

            <form onSubmit={handleContactSubmit} className="home-contact-form" noValidate>
              {/* Hidden honeypot anti-spam trap */}
              <input
                type="text"
                name="website"
                value={contactForm.website}
                onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="home-honeypot"
              />

              <div className="home-form-row">
                <label className="home-field">
                  <span>Name</span>
                  <input
                    type="text"
                    name="name"
                    placeholder="Your name"
                    maxLength={120}
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    required
                  />
                </label>
                <label className="home-field">
                  <span>Email</span>
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    maxLength={255}
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    required
                  />
                </label>
              </div>

              <label className="home-field">
                <span>Subject</span>
                <input
                  type="text"
                  name="subject"
                  placeholder="Project inquiry or role"
                  maxLength={200}
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                />
              </label>

              <label className="home-field">
                <span>Message</span>
                <textarea
                  name="message"
                  placeholder="Tell me a bit about what you're building (min. 10 characters)"
                  rows="4"
                  maxLength={5000}
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  required
                  minLength={10}
                />
              </label>

              <button type="submit" className="btn-primary home-submit-btn" disabled={contactLoading}>
                {contactLoading ? 'Sending...' : 'Send Message'}
              </button>

              {contactStatus && (
                <div className={`home-contact-status is-${contactStatus.type}`} role="status">
                  {contactStatus.message}
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onReactionUpdate={handleReactionUpdate}
      />
    </div>
  );
};

export default Home;
