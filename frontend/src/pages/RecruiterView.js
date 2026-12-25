import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { TechIcon } from '../utils/techIcons';
import { getProjectPath, availabilityMeta } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import { usePageMeta } from '../utils/seo';
import './RecruiterView.css';

const RecruiterView = () => {
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState({});
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [copied, setCopied] = useState(false);

  usePageMeta({
    title: 'Recruiter Brief | Firomsa Abdi',
    description: 'One-minute overview of Firomsa Abdi — summary, technical skills, strongest projects, experience, education, CV download, and contact details.',
    path: '/recruiter',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [p, s, pr, sk, tl] = await Promise.allSettled([
          API.get('/profile'),
          API.get('/content/settings'),
          API.get('/projects?limit=6'),
          API.get('/skills'),
          API.get('/content/timeline'),
        ]);
        if (p.status === 'fulfilled') setProfile(p.value.data.data || null);
        if (s.status === 'fulfilled') setSettings(s.value.data.data || {});
        if (pr.status === 'fulfilled') setProjects(pr.value.data.data || []);
        if (sk.status === 'fulfilled') {
          const cats = sk.value.data.data || [];
          setSkills(cats.flatMap((c) => c.skills.map((x) => ({ ...x, category: c.title }))));
        }
        if (tl.status === 'fulfilled') setTimeline(tl.value.data.data || []);
      } catch (_) {}
    };
    load();
  }, []);

  const email = settings.contact_email || 'naniabdi2504@gmail.com';
  const avail = availabilityMeta(settings.availability_status);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  return (
    <div className="rv-page">
      <div className="pg-container">
        <div className="rv-header">
          <div>
            <span className={`rv-avail tone-${avail.tone}`}>
              <span className="rv-dot" />
              {avail.label}
              {settings.availability_note ? ` · ${settings.availability_note}` : ''}
            </span>
            <h1>{profile?.name || 'Firomsa Abdi'}</h1>
            <p className="rv-role">{profile?.title || 'Full Stack Developer & Software Engineer'}</p>
            <p className="rv-summary">
              {profile?.bio ||
                'I build modern full-stack web applications from front to back — combining responsive React interfaces, structured Node.js APIs, and reliable database design.'}
            </p>
          </div>

          <div className="rv-actions">
            {profile?.resume_link ? (
              <a
                href={profile.resume_link}
                download="Firomsa-Abdi-Resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="pd-cta pd-cta-primary"
                onClick={() => trackEvent('resume_download', null, 'Recruiter Brief CV')}
              >
                Download CV (PDF)
              </a>
            ) : (
              <Link to="/resume" className="pd-cta pd-cta-primary">
                View Resume Summary
              </Link>
            )}
            <button type="button" className="pd-cta pd-cta-secondary" onClick={copyEmail}>
              {copied ? 'Email Copied!' : `Copy ${email}`}
            </button>
          </div>
        </div>

        <div className="rv-contact-bar">
          <span>Email: <strong>{email}</strong></span>
          <span>Phone: <strong>{settings.contact_phone || '+251925045213'}</strong></span>
          <span>Location: <strong>{settings.contact_location || 'Ethiopia, DD'}</strong></span>
          {settings.social_github && (
            <a href={settings.social_github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          )}
          {settings.social_linkedin && (
            <a href={settings.social_linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          )}
        </div>

        <div className="rv-grid">
          {/* Technical Skills */}
          <section className="rv-card">
            <h2>Core Technical Skills</h2>
            {skills.length > 0 ? (
              <div className="rv-skills">
                {skills.map((sk) => (
                  <span key={sk.id} className="rv-skill-chip">
                    <TechIcon name={sk.name} size={14} />
                    <span>{sk.name}</span>
                  </span>
                ))}
              </div>
            ) : (
              <div className="rv-skills">
                {['React.js', 'Node.js', 'Express', 'MySQL', 'PostgreSQL', 'JavaScript'].map((name) => (
                  <span key={name} className="rv-skill-chip">
                    <TechIcon name={name} size={14} />
                    <span>{name}</span>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Strongest Projects */}
          <section className="rv-card rv-span-2">
            <div className="rv-card-head">
              <h2>Selected Projects</h2>
              <Link to="/projects">Browse All →</Link>
            </div>
            {projects.length === 0 ? (
              <p className="rv-muted">Published projects appear here once connected to the database.</p>
            ) : (
              <div className="rv-projects">
                {projects.slice(0, 4).map((p) => (
                  <div key={p.id} className="rv-proj-item">
                    <div>
                      <Link to={getProjectPath(p)} className="rv-proj-title">{p.title}</Link>
                      <p>{p.description}</p>
                    </div>
                    <div className="rv-proj-links">
                      {p.live_link && (
                        <a
                          href={p.live_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent('live_demo_click', p.id, p.title)}
                        >
                          Live ↗
                        </a>
                      )}
                      {p.github_link && (
                        <a
                          href={p.github_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent('github_click', p.id, p.title)}
                        >
                          Code ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Experience & Education */}
          {timeline.length > 0 && (
            <section className="rv-card rv-span-full">
              <h2>Experience &amp; Education</h2>
              <div className="rv-timeline">
                {timeline.map((t) => (
                  <div key={t.id} className="rv-tl-row">
                    <span className="rv-tl-period">{t.period || t.type}</span>
                    <div>
                      <strong>{t.title}</strong>
                      {t.organization && <span className="rv-muted"> — {t.organization}</span>}
                      {t.description && <p className="rv-muted">{t.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecruiterView;
