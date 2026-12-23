import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import API from '../utils/api';
import Modal from '../components/Modal';
import { usePageMeta } from '../utils/seo';
import './Contact.css';

const DEFAULT_EMAIL = 'naniabdi2504@gmail.com';

const Contact = () => {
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
  const [copied, setCopied] = useState(false);

  usePageMeta({
    title: 'Contact | Firomsa Abdi',
    description: 'Get in touch with Firomsa Abdi for full-stack web development, backend APIs, UI/UX, or graphic design projects.',
    path: '/contact',
  });

  useEffect(() => {
    const svc = searchParams.get('service');
    if (svc) {
      setFormData((prev) => ({ ...prev, subject: svc }));
    }
  }, [searchParams]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEFAULT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.message.trim().length < 10) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Message Too Short',
        message: 'Please write at least 10 characters so I can understand your request.',
      });
      return;
    }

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
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Failed to Send',
        message:
          error.response?.data?.errors?.[0]?.msg ||
          error.response?.data?.message ||
          'Failed to send message. Please try again later.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contact">
      <div className="container">
        <div className="contact-content">
          <div className="contact-info">
            <h1>Get In Touch</h1>
            <p className="contact-subtitle">Have a project in mind? Let's talk about it.</p>

            <div className="contact-details">
              <div className="contact-item">
                <div className="contact-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div>
                  <h3>Location</h3>
                  <p>Ethiopia, DD</p>
                </div>
              </div>

              <div className="contact-item">
                <div className="contact-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <div>
                  <h3>Email</h3>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span>{DEFAULT_EMAIL}</span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      style={{
                        padding: '0.22rem 0.62rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        borderRadius: '6px',
                        background: 'rgba(0, 229, 255, 0.12)',
                        border: '1px solid rgba(0, 229, 255, 0.35)',
                        color: 'var(--cyan)',
                      }}
                    >
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </p>
                </div>
              </div>

              <div className="contact-item">
                <div className="contact-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </div>
                <div>
                  <h3>Phone</h3>
                  <p>+251925045213</p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="contact-form">
            {/* Hidden honeypot field to block spam bots */}
            <input
              type="text"
              name="website"
              value={formData.website}
              onChange={handleChange}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
            />

            <div className="form-row">
              <input type="text" name="name" placeholder="Your Name" value={formData.name} onChange={handleChange} required />
              <input type="email" name="email" placeholder="Your Email" value={formData.email} onChange={handleChange} required />
            </div>
            <input type="text" name="subject" placeholder="Subject / Service" value={formData.subject} onChange={handleChange} />
            <textarea name="message" placeholder="Your Message (minimum 10 characters)" rows="6" value={formData.message} onChange={handleChange} required minLength={10} />
            <button type="submit" disabled={loading}>
              {loading ? 'Sending message...' : 'Send Message'}
            </button>
          </form>

          <Modal
            isOpen={modal.isOpen}
            onClose={() => setModal({ ...modal, isOpen: false })}
            type={modal.type}
            title={modal.title}
            message={modal.message}
          />
        </div>
      </div>
    </div>
  );
};

export default Contact;
