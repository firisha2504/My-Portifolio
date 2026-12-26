import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import API from '../utils/api';
import Modal from '../components/Modal';
import { availabilityMeta } from '../utils/slug';
import { usePageMeta } from '../utils/seo';
import './Contact.css';

const FALLBACK_EMAIL = 'naniabdi2504@gmail.com';
const FALLBACK_PHONE = '+251925045213';
const FALLBACK_LOCATION = 'Ethiopia, DD';

const Contact = ({ siteSettings = {} }) => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: searchParams.get('service') || '',
    message: '',
    website: '', // honeypot anti-spam trap
  });
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [inlineError, setInlineError] = useState('');

  usePageMeta({
    title: 'Contact | Firomsa Abdi — Full Stack Developer & Software Engineer',
    description: 'Get in touch with Firomsa Abdi for software development projects, design work, and creative collaborations.',
    path: '/contact',
  });

  useEffect(() => {
    const svc = searchParams.get('service');
    if (svc) {
      setFormData((prev) => ({ ...prev, subject: svc }));
    }
  }, [searchParams]);

  const email = siteSettings.contact_email || FALLBACK_EMAIL;
  const phone = siteSettings.contact_phone || FALLBACK_PHONE;
  const location = siteSettings.contact_location || FALLBACK_LOCATION;
  const avail = siteSettings.availability_status ? availabilityMeta(siteSettings.availability_status) : null;

  const hasSocials =
    Boolean(siteSettings.social_github) ||
    Boolean(siteSettings.social_linkedin) ||
    Boolean(siteSettings.social_twitter);

  const handleChange = (e) => {
    if (inlineError) setInlineError('');
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2400);
    } catch (_) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setInlineError('');

    if (!formData.name.trim()) {
      setInlineError('Please enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setInlineError('Please enter a valid email address.');
      return;
    }

    if (formData.message.trim().length < 10) {
      setInlineError('Message must be at least 10 characters long.');
      return;
    }

    if (loading) return;
    setLoading(true);
    try {
      await API.post('/contacts', formData);
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Message Sent!',
        message: 'Thank you for reaching out! I will get back to you as soon as possible.',
      });
      setFormData({ name: '', email: '', subject: '', message: '', website: '' });
    } catch (error) {
      const msg =
        error.response?.data?.errors?.[0]?.msg ||
        error.response?.data?.message ||
        'Failed to send message. Please try again later.';
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Failed to Send',
        message: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ct-page">
      <div className="ct-bg-glow" aria-hidden="true" />

      <div className="ct-container">
        <div className="ct-grid">
          {/* LEFT: Intro, Availability, Contact Cards & Real Socials */}
          <div className="ct-info">
            <span className="ct-badge">LET'S CONNECT</span>

            <h1 className="ct-title">Let's Build Something Great Together</h1>

            <p className="ct-desc">
              I welcome full-stack web development projects, backend/API engineering, database architecture, and software collaborations. Share your idea or project goals and I'll get back to you promptly.
            </p>

            {avail && (
              <div className={`ct-avail tone-${avail.tone}`}>
                <span className="ct-avail-dot" aria-hidden="true" />
                <span>
                  {avail.label}
                  {siteSettings.availability_note ? ` · ${siteSettings.availability_note}` : ''}
                </span>
              </div>
            )}

            <div className="ct-cards">
              {/* Email Card */}
              <div className="ct-card">
                <div className="ct-card-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div className="ct-card-body">
                  <span className="ct-card-label">Email</span>
                  <div className="ct-card-value-row">
                    <a href={`mailto:${email}`} className="ct-card-link">
                      {email}
                    </a>
                    <button
                      type="button"
                      className="ct-copy-btn"
                      onClick={handleCopyEmail}
                      aria-label="Copy email address"
                    >
                      {copiedToast ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Phone Card */}
              <div className="ct-card">
                <div className="ct-card-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </div>
                <div className="ct-card-body">
                  <span className="ct-card-label">Phone</span>
                  <a href={`tel:${phone.replace(/\s+/g, '')}`} className="ct-card-link">
                    {phone}
                  </a>
                </div>
              </div>

              {/* Location Card */}
              <div className="ct-card">
                <div className="ct-card-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div className="ct-card-body">
                  <span className="ct-card-label">Location</span>
                  <span className="ct-card-text">{location}</span>
                </div>
              </div>
            </div>

            {/* Real Social Links Only */}
            {hasSocials && (
              <div className="ct-socials">
                <span className="ct-socials-label">Connect online</span>
                <div className="ct-social-row">
                  {siteSettings.social_github && (
                    <a
                      href={siteSettings.social_github}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="GitHub"
                      className="ct-social-btn"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                      </svg>
                      <span>GitHub</span>
                    </a>
                  )}
                  {siteSettings.social_linkedin && (
                    <a
                      href={siteSettings.social_linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="LinkedIn"
                      className="ct-social-btn"
                    >
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                      </svg>
                      <span>LinkedIn</span>
                    </a>
                  )}
                  {siteSettings.social_twitter && (
                    <a
                      href={siteSettings.social_twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="X / Twitter"
                      className="ct-social-btn"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                      <span>X</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Premium Contact Form Card */}
          <div className="ct-form-wrap">
            <form onSubmit={handleSubmit} className="ct-form-card" noValidate>
              {/* Hidden honeypot field to block spam bots */}
              <input
                type="text"
                name="website"
                value={formData.website}
                onChange={handleChange}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="ct-honeypot"
              />

              <div className="ct-form-head">
                <h2>Send a Message</h2>
                <p>Fill out the form below and I'll reply as soon as I can.</p>
              </div>

              {inlineError && (
                <div className="ct-inline-error" role="alert">
                  {inlineError}
                </div>
              )}

              <div className="ct-form-row">
                <div className="ct-field">
                  <label htmlFor="contact-name">Full Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    placeholder="Your full name"
                    value={formData.name}
                    onChange={handleChange}
                    maxLength={120}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="ct-field">
                  <label htmlFor="contact-email">Email Address</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    maxLength={255}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="ct-field">
                <label htmlFor="contact-subject">Subject / Service</label>
                <input
                  id="contact-subject"
                  type="text"
                  name="subject"
                  placeholder="Web application, REST API, collaboration..."
                  value={formData.subject}
                  onChange={handleChange}
                  maxLength={200}
                />
              </div>

              <div className="ct-field">
                <div className="ct-label-row">
                  <label htmlFor="contact-message">Message</label>
                  <span className="ct-char-hint">Min 10 characters</span>
                </div>
                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Tell me a bit about your project, timeline, or question..."
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={5000}
                  required
                />
              </div>

              <button type="submit" className="ct-submit-btn" disabled={loading}>
                {loading ? (
                  <>
                    <span className="ct-spinner" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    <span>Send Message</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Copy Success Toast */}
      {copiedToast && (
        <div className="ct-toast" role="status" aria-live="polite">
          Email copied to clipboard
        </div>
      )}

      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        type={modal.type}
        title={modal.title}
        message={modal.message}
      />
    </section>
  );
};

export default Contact;
