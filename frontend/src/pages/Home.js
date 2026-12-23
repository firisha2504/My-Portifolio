import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { matchesTechFilter, TechIcon } from '../utils/techIcons';
import { availabilityMeta } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import { usePageMeta } from '../utils/seo';
import { useReducedMotion } from '../utils/useReducedMotion';
import HeroCanvas from '../components/HeroCanvas';
import FSLogo from '../components/FSLogo';
import AboutSplit from '../components/AboutSplit';
import TechUniverse from '../components/TechUniverse';
import SkillsMatrix from '../components/SkillsMatrix';
import ServicesSection from '../components/ServicesSection';
import TimelineSection from '../components/TimelineSection';
import TestimonialsSection from '../components/TestimonialsSection';
import ProjectCard, { FeaturedProjectCard, selectFeaturedProject } from '../components/ProjectCard';
import ProjectDetailModal from '../components/ProjectDetailModal';
import './Home.css';

const roles = [
  'Full Stack Developer',
  'Graphic Designer',
  'Creative Problem Solver',
  'React.js Enthusiast',
  'Node.js Developer',
  'Clean Code Advocate',
];

const NAME = 'Firomsa Abdi';

const Home = ({ onDetectPython, siteSettings = {} }) => {
  const [profile, setProfile] = useState(null);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [services, setServices] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [displayedName, setDisplayedName] = useState('');
  const [isDeletingName, setIsDeletingName] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '', website: '' });
  const [contactStatus, setContactStatus] = useState(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  usePageMeta({
    title: siteSettings.seo_title || 'Firomsa Abdi | Full Stack Developer & Graphic Designer',
    description: siteSettings.seo_description || undefined,
    image: siteSettings.seo_og_image || undefined,
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profile?.name || NAME,
      jobTitle: 'Full Stack Developer & Graphic Designer',
      url: 'https://firo-portifolio.vercel.app/',
    },
  });

  // Interactive upgrades
  const [heroMouse, setHeroMouse] = useState({ x: 0.5, y: 0.5 });
  const [avatarTilt, setAvatarTilt] = useState({ rx: 0, ry: 0 });
  const [selectedTech, setSelectedTech] = useState('');
  const [activeProject, setActiveProject] = useState(null);
  const heroRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Typewriter effect for roles
  useEffect(() => {
    if (prefersReduced) {
      setDisplayed('Full Stack Developer · Graphic Designer');
      return;
    }
    const current = roles[roleIndex];
    let timeout;

    if (!isDeleting && displayed.length < current.length) {
      timeout = setTimeout(() => setDisplayed(current.slice(0, displayed.length + 1)), 75);
    } else if (!isDeleting && displayed.length === current.length) {
      timeout = setTimeout(() => setIsDeleting(true), 1750);
    } else if (isDeleting && displayed.length > 0) {
      timeout = setTimeout(() => setDisplayed(current.slice(0, displayed.length - 1)), 42);
    } else if (isDeleting && displayed.length === 0) {
      setIsDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }

    return () => clearTimeout(timeout);
  }, [displayed, isDeleting, roleIndex, prefersReduced]);

  // Typewriter effect for name
  useEffect(() => {
    const name = profile?.name || NAME;
    if (prefersReduced) {
      setDisplayedName(name);
      return;
    }
    let timeout;

    if (!isDeletingName && displayedName.length < name.length) {
      timeout = setTimeout(() => setDisplayedName(name.slice(0, displayedName.length + 1)), 150);
    } else if (!isDeletingName && displayedName.length === name.length) {
      timeout = setTimeout(() => setIsDeletingName(true), 3200);
    } else if (isDeletingName && displayedName.length > 0) {
      timeout = setTimeout(() => setDisplayedName(name.slice(0, displayedName.length - 1)), 100);
    } else if (isDeletingName && displayedName.length === 0) {
      timeout = setTimeout(() => setIsDeletingName(false), 550);
    }

    return () => clearTimeout(timeout);
  }, [displayedName, isDeletingName, profile, prefersReduced]);

  const fetchAllData = async () => {
    try {
      const [profileRes, projectsRes, skillsRes, servicesRes, timelineRes, testimonialsRes] = await Promise.allSettled([
        API.get('/profile'),
        API.get('/projects?limit=12'),
        API.get('/skills'),
        API.get('/content/services'),
        API.get('/content/timeline'),
        API.get('/content/testimonials'),
      ]);

      if (profileRes.status === 'fulfilled') setProfile(profileRes.value.data.data || null);
      const fetchedProjects = projectsRes.status === 'fulfilled' ? (projectsRes.value.data.data || []) : [];
      setProjects(fetchedProjects);

      const skillCategories = skillsRes.status === 'fulfilled' ? (skillsRes.value.data.data || []) : [];
      const flatSkills = skillCategories.flatMap((category) =>
        category.skills.map((skill) => ({
          ...skill,
          icon: category.icon,
          category: category.title,
        }))
      );
      setSkills(flatSkills);

      if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data.data || []);
      if (timelineRes.status === 'fulfilled') setTimeline(timelineRes.value.data.data || []);
      if (testimonialsRes.status === 'fulfilled') setTestimonials(testimonialsRes.value.data.data || []);

      // Auto-detect Python presence in real portfolio data (no invented tech!)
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

  const filteredProjects = useMemo(() => {
    if (!selectedTech) return projects.slice(0, 7);
    return projects.filter((p) => matchesTechFilter(p, selectedTech));
  }, [projects, selectedTech]);

  // Deterministically pick Featured/Spotlight project from real data completeness
  const { featured: featuredProject, isExplicit: isExplicitFeatured } = useMemo(() => {
    if (selectedTech) return { featured: null, isExplicit: false };
    return selectFeaturedProject(filteredProjects);
  }, [filteredProjects, selectedTech]);

  const galleryProjects = useMemo(() => {
    if (!featuredProject) return filteredProjects;
    return filteredProjects.filter((p) => p.id !== featuredProject.id);
  }, [filteredProjects, featuredProject]);

  const handleHeroMouseMove = (e) => {
    if (prefersReduced || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setHeroMouse({ x, y });
  };

  const handleAvatarMove = (e) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setAvatarTilt({ rx: (0.5 - y) * 7, ry: (x - 0.5) * 8 });
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();

    if (contactForm.message.trim().length < 10) {
      setContactStatus({ type: 'error', message: 'Message must be at least 10 characters long.' });
      return;
    }

    setContactLoading(true);
    setContactStatus(null);
    try {
      await API.post('/contacts', contactForm);
      setContactStatus({ type: 'success', message: 'Thank you! I will get back to you soon.' });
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

  const handleRequestService = (serviceTitle) => {
    setContactForm((prev) => ({ ...prev, subject: serviceTitle }));
    const contactEl = document.getElementById('contact');
    if (contactEl) contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyEmail = async () => {
    const email = siteSettings.contact_email || 'naniabdi2504@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch (_) {}
  };

  const avail = availabilityMeta(siteSettings.availability_status);

  const scrollToNext = (e) => {
    e.preventDefault();
    const aboutEl = document.getElementById('about');
    if (aboutEl) {
      aboutEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="home-page">
      {/* ===== PROFESSIONAL TWO-COLUMN HERO SECTION ===== */}
      <section
        id="hero"
        ref={heroRef}
        className="home"
        onMouseMove={handleHeroMouseMove}
        style={{
          '--mx': `${heroMouse.x * 100}%`,
          '--my': `${heroMouse.y * 100}%`,
        }}
      >
        <div className="hero-subtle-grid" aria-hidden="true" />
        <HeroCanvas mousePos={heroMouse} />
        <div className="hero-spotlight" aria-hidden="true" />

        <div className="hero-container">
          <div className="hero-grid">
            {/* Left Column: Hierarchy, Roles, Stack & CTAs */}
            <div className="hero-content">
              <div className="hero-eyebrow-chip">
                <span className="hero-status-dot" aria-hidden="true" />
                <span>Full Stack Developer &amp; Graphic Designer · {avail.label}</span>
              </div>

              <h1 className="hero-heading">
                Hi, I'm{' '}
                <span className="hero-name">
                  {displayedName || (prefersReduced ? NAME : '')}
                  <span className="name-cursor" aria-hidden="true">|</span>
                </span>
              </h1>

              <div className="typewriter-wrapper" aria-live="polite">
                <span className="typewriter-text">{displayed}</span>
                <span className="typewriter-cursor" aria-hidden="true">|</span>
              </div>

              <p className="hero-bio">
                {profile?.bio ||
                  'I design and build modern web applications from front to back — combining clean architecture, thoughtful interfaces, and strong visual identity.'}
              </p>

              <div className="hero-tags" aria-label="Core technologies">
                <span><TechIcon name="React" size={13} /> React.js</span>
                <span><TechIcon name="Node.js" size={13} /> Node.js</span>
                <span><TechIcon name="Express" size={13} /> Express</span>
                <span><TechIcon name="MySQL" size={13} /> MySQL</span>
                <span><TechIcon name="Photoshop" size={13} /> Photoshop</span>
                <span><TechIcon name="Illustrator" size={13} /> Illustrator</span>
              </div>

              <div className="hero-buttons">
                <a href="#projects" className="btn-primary hero-cta-primary">
                  <span>View My Work</span>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
                <a href="#contact" className="btn-secondary hero-cta-secondary">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  <span>Hire Me</span>
                </a>
                {profile?.resume_link && (
                  <a
                    href={profile.resume_link}
                    download="Firomsa-Abdi-Resume.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline hero-cta-outline"
                    onClick={() => trackEvent('resume_download', null, 'Hero CV Download')}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                    </svg>
                    <span>Download CV</span>
                  </a>
                )}
                <Link to="/recruiter" className="btn-outline hero-cta-outline">
                  <span>Recruiter View</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Refined Rounded-Rectangle Portrait */}
            <div className="hero-visual">
              <div className="hero-portrait-glow" aria-hidden="true" />
              <div
                className="hero-portrait-frame"
                onMouseMove={handleAvatarMove}
                onMouseLeave={() => setAvatarTilt({ rx: 0, ry: 0 })}
                style={{
                  transform: prefersReduced
                    ? undefined
                    : `perspective(1000px) rotateX(${avatarTilt.rx}deg) rotateY(${avatarTilt.ry}deg)`,
                }}
              >
                <div className="hero-portrait-backing" aria-hidden="true" />
                <div className="hero-portrait-surface">
                  {profile?.profile_image ? (
                    <img
                      src={profile.profile_image}
                      alt={profile.name || NAME}
                      className="hero-portrait-img"
                      loading="eager"
                    />
                  ) : (
                    <div className="hero-portrait-placeholder" aria-label={profile?.name || NAME}>
                      <FSLogo size={88} />
                      <span>{profile?.name || NAME}</span>
                      <small>Developer &amp; Designer</small>
                    </div>
                  )}
                  <div className="hero-portrait-scrim" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          <div className="home-stats">
            <div className="home-stat-card">
              <div className="stat-number">5+</div>
              <div className="stat-text">Years Experience</div>
            </div>
            <div className="home-stat-card">
              <div className="stat-number">30+</div>
              <div className="stat-text">Projects Completed</div>
            </div>
            <div className="home-stat-card">
              <div className="stat-number">15+</div>
              <div className="stat-text">Happy Clients</div>
            </div>
            <div className="home-stat-card">
              <div className="stat-number">10+</div>
              <div className="stat-text">Technologies</div>
            </div>
          </div>
        </div>

        <a href="#about" onClick={scrollToNext} className="scroll-indicator" aria-label="Scroll to About section">
          <div className="mouse" />
        </a>
      </section>

      {/* ===== PHASE 6: CREATIVE ABOUT SECTION ===== */}
      <section id="about" className="about-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">About Me</span>
            <h2>Who I Am</h2>
            <p>Building digital experiences with passion and precision</p>
          </div>

          <div className="about-content">
            <div className="about-main">
              <div className="about-text-card">
                <div className="about-greeting">
                  <span className="greeting-badge">👋 Hello!</span>
                </div>
                <p className="about-intro">
                  I'm <span className="highlight">{profile?.name || NAME}</span>,
                  a passionate full-stack developer who loves building meaningful digital experiences.
                </p>
                <p className="about-description">
                  {profile?.bio ||
                    'I design and develop modern web applications from front to back, combining clean UI design, powerful backend functionality, and efficient database management to create meaningful digital experiences.'}
                </p>
                <p className="about-tech">
                  With the <span className="tech-highlight">MERN stack</span> as my core toolkit,
                  I build responsive, database-driven applications that solve real-world problems.
                </p>
              </div>

              <div className="about-highlights-grid">
                <div className="highlight-card">
                  <span className="highlight-emoji">🚀</span>
                  <h4>Fast Learner</h4>
                  <p>Adapts quickly to new technologies</p>
                </div>
                <div className="highlight-card">
                  <span className="highlight-emoji">💡</span>
                  <h4>Problem Solver</h4>
                  <p>Elegant solutions to complex problems</p>
                </div>
                <div className="highlight-card">
                  <span className="highlight-emoji">🤝</span>
                  <h4>Team Player</h4>
                  <p>Thrives in collaborative environments</p>
                </div>
                <div className="highlight-card">
                  <span className="highlight-emoji">✨</span>
                  <h4>Detail Oriented</h4>
                  <p>Cares about quality and architecture</p>
                </div>
              </div>
            </div>

            {/* Interactive Developer vs Designer Split */}
            <AboutSplit />

            {/* Grouped Skills Matrix (Frontend, Backend, Database, Tools, Graphic Design) */}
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
        </div>
      </section>

      {/* Experience, Education & Certifications Timeline (renders when real items exist) */}
      <TimelineSection items={timeline} />

      {/* Services Section (renders when real services are published) */}
      <ServicesSection services={services} onRequestService={handleRequestService} />

      {/* ===== PHASE 4: INTERACTIVE TECHNOLOGY UNIVERSE ===== */}
      <TechUniverse
        skills={skills}
        projects={projects}
        selectedTech={selectedTech}
        onSelectTech={setSelectedTech}
        onSelectProject={setActiveProject}
      />

      {/* ===== REDESIGNED PREMIUM PROJECTS GALLERY ===== */}
      <section id="projects" className="projects-section">
        <div className="pg-container">
          <div className="pg-header">
            <span className="section-badge">Selected Work</span>
            <h2>Featured Projects</h2>
            <p>
              Production web applications, interfaces, and creative builds crafted with modern architecture and visual polish.
            </p>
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
                Show All ✕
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
              {featuredProject && (
                <FeaturedProjectCard
                  project={featuredProject}
                  isExplicit={isExplicitFeatured}
                  onSelect={setActiveProject}
                  activeFilter={selectedTech}
                />
              )}

              {galleryProjects.length > 0 && (
                <div className="pg-grid">
                  {galleryProjects.map((project, index) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      index={index}
                      onSelect={setActiveProject}
                      activeFilter={selectedTech}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          <div className="view-all-projects" style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/projects" className="btn-outline">View All Projects</Link>
            <Link to="/designs" className="btn-outline">Graphic Design Gallery →</Link>
          </div>
        </div>
      </section>

      {/* Genuine Client Testimonials (renders only when published items exist) */}
      <TestimonialsSection testimonials={testimonials} />

      {/* Contact Section */}
      <section id="contact" className="contact-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">Get In Touch</span>
            <h2>Let's Work Together</h2>
            <p>Have a project in mind? Let's talk about it.</p>
          </div>

          <div className="contact-wrapper">
            <div className="contact-info-cards">
              <div className="contact-info-card">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                <h3>Email</h3>
                <p>{siteSettings.contact_email || 'naniabdi2504@gmail.com'}</p>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.26rem 0.7rem',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    borderRadius: '6px',
                    background: 'rgba(0, 229, 255, 0.1)',
                    border: '1px solid rgba(0, 229, 255, 0.3)',
                    color: 'var(--cyan)',
                  }}
                >
                  {emailCopied ? 'Copied!' : 'Copy Email'}
                </button>
              </div>

              <div className="contact-info-card">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <h3>Location</h3>
                <p>Ethiopia, DD</p>
              </div>

              <div className="contact-info-card">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <h3>Phone</h3>
                <p>+251925045213</p>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="contact-form-inline">
              {/* Hidden honeypot anti-spam trap */}
              <input
                type="text"
                name="website"
                value={contactForm.website}
                onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
              />
              <div className="form-row">
                <input
                  type="text"
                  name="name"
                  placeholder="Your Name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  required
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Your Email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  required
                />
              </div>
              <input
                type="text"
                name="subject"
                placeholder="Subject"
                value={contactForm.subject}
                onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
              />
              <textarea
                name="message"
                placeholder="Your Message (minimum 10 characters)"
                rows="5"
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                required
                minLength={10}
              />
              <button type="submit" className="btn-primary" disabled={contactLoading}>
                {contactLoading ? 'Sending message...' : 'Send Message'}
              </button>

              {contactStatus && (
                <div className={`contact-status ${contactStatus.type}`}>
                  {contactStatus.message}
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* Immersive Project Detail Modal */}
      <ProjectDetailModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </div>
  );
};

export default Home;
