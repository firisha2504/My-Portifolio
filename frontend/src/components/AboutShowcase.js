import React from 'react';
import { useInView } from '../utils/useInView';
import { useReducedMotion } from '../utils/useReducedMotion';
import FSLogo from './FSLogo';
import './AboutShowcase.css';

const QUALITIES = [
  {
    title: 'Fast Learner',
    desc: 'Quickly picks up new tools, frameworks, and modern engineering workflows.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    title: 'Problem Solver',
    desc: 'Breaks complex requirements into clean, reliable, practical solutions.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" />
      </svg>
    ),
  },
  {
    title: 'Team Player',
    desc: 'Communicates clearly and collaborates smoothly across design and code.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    title: 'Detail Oriented',
    desc: 'Focused on clean architecture, visual balance, and consistent polish.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
];

const DEFAULT_PARAGRAPHS = [
  "I'm Firomsa Abdi, a passionate full-stack developer who loves building reliable, meaningful software applications.",
  'I architect and develop modern web applications from front to back — combining clean React interfaces, structured Node.js and Express APIs, and efficient relational database design.',
  'With technologies like JavaScript, React, Node.js, Express, MySQL, and PostgreSQL, I build responsive, database-driven systems that solve real-world problems.',
  'I focus on readable code, maintainable architecture, security, and practical performance across the entire stack.',
];

const AboutShowcase = ({ profile, siteSettings = {}, showHeader = true }) => {
  const prefersReduced = useReducedMotion();
  const [ref, inView] = useInView({ threshold: 0.08 });

  const name = profile?.name || 'Firomsa Abdi';
  const title = profile?.title || 'Full Stack Developer & Software Engineer';
  const location = siteSettings.contact_location || '';
  // Uses dedicated About Me image when set; falls back to existing Hero profile image
  const aboutImage = profile?.about_image || profile?.profile_image || '';

  // Keep admin-managed bio editable while formatting nicely into readable paragraphs
  const bioParagraphs = profile?.bio
    ? profile.bio
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : DEFAULT_PARAGRAPHS;

  return (
    <div ref={ref} className={`ab-showcase ${inView || prefersReduced ? 'is-revealed' : ''}`}>
      {showHeader && (
        <header className="ab-header">
          <span className="ab-eyebrow">ABOUT ME · THE PERSON BEHIND THE CODE</span>
          <h2 className="ab-title">More Than Just Code</h2>
          <p className="ab-subtitle">Building digital experiences with passion and precision.</p>
        </header>
      )}

      <div className="ab-main-grid">
        {/* Left: Modern Profile Card */}
        <aside className="ab-profile-card">
          <div className="ab-avatar-frame">
            {aboutImage ? (
              <img src={aboutImage} alt={name} className="ab-avatar-img" loading="lazy" />
            ) : (
              <div className="ab-avatar-fallback" aria-label={name}>
                <FSLogo size={68} />
              </div>
            )}
          </div>

          <div className="ab-profile-info">
            <h3>{name}</h3>
            <p className="ab-profile-role">{title}</p>

            <div className="ab-identity-pills">
              <span className="ab-id-pill dev">Full Stack</span>
              <span className="ab-id-pill des">Software Engineering</span>
            </div>

            {location && (
              <div className="ab-profile-loc">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{location}</span>
              </div>
            )}
          </div>
        </aside>

        {/* Right: Readable Biography + 2x2 Quality Cards */}
        <div className="ab-right-col">
          <div className="ab-bio-card">
            {bioParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="ab-qualities-grid">
            {QUALITIES.map((q, i) => (
              <article
                key={q.title}
                className="ab-quality-card"
                style={{ '--q-delay': `${i * 70}ms` }}
              >
                <div className="ab-quality-icon" aria-hidden="true">
                  {q.icon}
                </div>
                <div className="ab-quality-copy">
                  <h4>{q.title}</h4>
                  <p>{q.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutShowcase;
