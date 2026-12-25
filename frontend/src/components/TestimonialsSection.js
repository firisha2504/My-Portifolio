import React, { useState, useEffect, useCallback } from 'react';
import API from '../utils/api';
import { getVisitorId } from '../utils/visitorId';
import './TestimonialsSection.css';

export const REACTION_OPTIONS = [
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'like', emoji: '👍', label: 'Like' },
  { type: 'applause', emoji: '👏', label: 'Applause' },
  { type: 'awesome', emoji: '🔥', label: 'Awesome' },
  { type: 'amazing', emoji: '🤩', label: 'Amazing' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGE_SIZE = 6;

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase() || '?';
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const ReviewModal = ({ isOpen, onClose }) => {
  const emptyForm = {
    name: '',
    email: '',
    company: '',
    position: '',
    project_name: '',
    rating: '',
    review_text: '',
    website: '',
  };
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    setFeedback({ type: '', message: '' });
    if (!file) return;
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type)) {
      setFeedback({ type: 'error', message: 'Please select a JPG, PNG, WEBP, or GIF image.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Profile photo must be 5 MB or smaller.' });
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim();
    const cleanReview = form.review_text.trim();

    if (cleanName.length < 2) {
      setFeedback({ type: 'error', message: 'Please enter your full name.' });
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (cleanReview.length < 15) {
      setFeedback({ type: 'error', message: 'Please write at least 15 characters for your review.' });
      return;
    }
    if (cleanReview.length > 1500) {
      setFeedback({ type: 'error', message: 'Review message cannot exceed 1,500 characters.' });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: '', message: '' });

    try {
      const fd = new FormData();
      fd.append('name', cleanName);
      fd.append('email', cleanEmail);
      fd.append('company', form.company.trim());
      fd.append('position', form.position.trim());
      fd.append('project_name', form.project_name.trim());
      fd.append('review_text', cleanReview);
      fd.append('website', form.website);
      if (form.rating) fd.append('rating', String(form.rating));
      if (photoFile) fd.append('photo', photoFile);

      const { data } = await API.post('/testimonials', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFeedback({
        type: 'success',
        message: data?.message || 'Thank you! Your review has been submitted and is awaiting admin review.',
      });
      setForm(emptyForm);
      setPhotoFile(null);
      setPhotoPreview('');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to submit your review right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tm-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="tm-modal-title">
      <div className="tm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tm-modal-head">
          <div>
            <h3 id="tm-modal-title">Write a Review</h3>
            <p>Share your experience working with Firomsa. Reviews are published after approval.</p>
          </div>
          <button type="button" className="tm-close-btn" onClick={onClose} aria-label="Close review modal">
            ✕
          </button>
        </div>

        {feedback.message && (
          <div
            className={`tm-feedback ${feedback.type === 'success' ? 'is-success' : 'is-error'}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            {feedback.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="tm-form" noValidate>
          {/* Honeypot anti-spam trap */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="tm-hp"
          />

          <div className="tm-row">
            <div className="tm-field">
              <label htmlFor="tm-name">Full Name *</label>
              <input
                id="tm-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your full name"
                maxLength={120}
                required
              />
            </div>

            <div className="tm-field">
              <label htmlFor="tm-email">
                Email Address * <small>(kept private)</small>
              </label>
              <input
                id="tm-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                maxLength={255}
                required
              />
            </div>
          </div>

          <div className="tm-row">
            <div className="tm-field">
              <label htmlFor="tm-company">Company Name</label>
              <input
                id="tm-company"
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Optional"
                maxLength={120}
              />
            </div>

            <div className="tm-field">
              <label htmlFor="tm-position">Job Title</label>
              <input
                id="tm-position"
                type="text"
                value={form.position}
                onChange={(e) => setForm({ ...form, position: e.target.value })}
                placeholder="Optional"
                maxLength={120}
              />
            </div>
          </div>

          <div className="tm-row">
            <div className="tm-field">
              <label htmlFor="tm-project">Project / Service</label>
              <input
                id="tm-project"
                type="text"
                value={form.project_name}
                onChange={(e) => setForm({ ...form, project_name: e.target.value })}
                placeholder="e.g., Web App, REST API, E-Commerce Platform"
                maxLength={150}
              />
            </div>

            <div className="tm-field">
              <label>Star Rating (optional)</label>
              <div className="tm-star-picker" role="group" aria-label="Select star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`tm-star-btn ${Number(form.rating) >= star ? 'is-on' : ''}`}
                    onClick={() => setForm({ ...form, rating: Number(form.rating) === star ? '' : star })}
                    aria-label={`Rate ${star} out of 5`}
                    aria-pressed={Number(form.rating) === star}
                  >
                    ★
                  </button>
                ))}
                {form.rating && (
                  <button
                    type="button"
                    className="tm-clear-rating"
                    onClick={() => setForm({ ...form, rating: '' })}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="tm-field">
            <label htmlFor="tm-photo">Profile Photo (optional, max 5 MB)</label>
            <div className="tm-photo-row">
              {photoPreview && (
                <img src={photoPreview} alt="Preview" className="tm-photo-preview" />
              )}
              <label htmlFor="tm-photo" className="tm-upload-label">
                {photoFile ? photoFile.name : 'Choose Image'}
              </label>
              <input
                id="tm-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoChange}
                hidden
              />
              {photoFile && (
                <button
                  type="button"
                  className="tm-clear-rating"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreview('');
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="tm-field">
            <div className="tm-label-row">
              <label htmlFor="tm-review">Your Review *</label>
              <span className="tm-char-count">{form.review_text.length} / 1500</span>
            </div>
            <textarea
              id="tm-review"
              rows="4"
              value={form.review_text}
              onChange={(e) => setForm({ ...form, review_text: e.target.value })}
              placeholder="Share what it was like collaborating together (minimum 15 characters)..."
              maxLength={1500}
              required
            />
          </div>

          <div className="tm-modal-actions">
            <button type="button" className="tm-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="tm-btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const TestimonialsSection = () => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, hasMore: false, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [reactingId, setReactingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadPage = useCallback(async (page = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const visitorId = getVisitorId();
      const { data } = await API.get('/testimonials', {
        params: { page, limit: PAGE_SIZE },
        headers: visitorId ? { 'x-visitor-id': visitorId } : undefined,
      });
      const list = Array.isArray(data?.data) ? data.data : [];
      setItems((prev) => (append ? [...prev, ...list] : list));
      setPagination(data?.pagination || { page, hasMore: false, total: list.length });
    } catch (err) {
      console.error(
        '[Testimonials] Failed to load public testimonials:',
        err.response?.status || 'NETWORK/CORS',
        err.response?.data || err.message
      );
      if (!append) {
        setError(
          err.response?.data?.message || 'Unable to load testimonials right now.'
        );
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadPage(1, false);
  }, [loadPage]);

  const handleReact = async (testimonialId, reactionType) => {
    setReactingId(testimonialId);
    try {
      const visitorId = getVisitorId();
      const { data } = await API.post(
        `/testimonials/${testimonialId}/reactions`,
        { reaction_type: reactionType },
        { headers: visitorId ? { 'x-visitor-id': visitorId } : undefined }
      );
      if (data?.data) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === testimonialId
              ? {
                  ...item,
                  reactions: data.data.reactions,
                  viewer_reaction: data.data.viewer_reaction,
                }
              : item
          )
        );
      }
    } catch (err) {
      console.error(
        '[Testimonials] Failed to update reaction:',
        err.response?.status || 'NETWORK/CORS',
        err.response?.data || err.message
      );
    } finally {
      setReactingId(null);
    }
  };

  return (
    <section id="testimonials" className="tm-section" aria-labelledby="tm-heading">
      <div className="tm-container">
        <div className="tm-header">
          <div>
            <span className="section-badge">Testimonials</span>
            <h2 id="tm-heading">What Clients Say</h2>
            <p>Verified feedback from clients and collaborators. Share your own experience below.</p>
          </div>
          <button
            type="button"
            className="tm-btn-primary tm-write-btn"
            onClick={() => setModalOpen(true)}
          >
            Write a Review
          </button>
        </div>

        {loading && (
          <div className="tm-grid" aria-label="Loading testimonials">
            {[0, 1, 2].map((i) => (
              <div key={i} className="tm-skeleton" aria-hidden="true" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="tm-empty" role="alert">
            <p>{error}</p>
            <button type="button" className="tm-btn-secondary" onClick={() => loadPage(1, false)}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="tm-empty">
            <p>No testimonials published yet. Worked together? Be the first to share a review.</p>
            <button type="button" className="tm-btn-primary" onClick={() => setModalOpen(true)}>
              Write the First Review
            </button>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <>
            <div className="tm-grid">
              {items.map((item) => {
                const roleLine = [item.position || item.role, item.company].filter(Boolean).join(' · ');
                const publishedDate = formatDate(item.approved_at || item.created_at);
                const reactions = item.reactions || {};

                return (
                  <article
                    key={item.id}
                    className={`tm-card ${item.is_featured ? 'is-featured' : ''}`}
                  >
                    <div className="tm-card-top">
                      <div className="tm-author">
                        {item.photo_url ? (
                          <img
                            src={item.photo_url}
                            alt={item.name}
                            className="tm-avatar"
                            loading="lazy"
                          />
                        ) : (
                          <span className="tm-avatar tm-avatar-fallback" aria-hidden="true">
                            {getInitials(item.name)}
                          </span>
                        )}
                        <div className="tm-author-meta">
                          <strong>{item.name}</strong>
                          {roleLine && <span>{roleLine}</span>}
                        </div>
                      </div>

                      {item.is_featured && (
                        <span className="tm-featured-badge">Featured</span>
                      )}
                    </div>

                    {(item.rating || item.project_name || item.project_title) && (
                      <div className="tm-meta-row">
                        {item.rating && (
                          <span className="tm-stars" aria-label={`Rated ${item.rating} out of 5 stars`}>
                            {'★'.repeat(Math.min(5, Math.max(1, Number(item.rating))))}
                            <span className="tm-stars-dim">
                              {'★'.repeat(Math.max(0, 5 - Number(item.rating)))}
                            </span>
                          </span>
                        )}
                        {(item.project_name || item.project_title) && (
                          <span className="tm-project-tag">
                            {item.project_name || item.project_title}
                          </span>
                        )}
                      </div>
                    )}

                    <blockquote className="tm-quote">
                      “{item.review_text || item.quote}”
                    </blockquote>

                    <div className="tm-card-footer">
                      <div className="tm-reactions" role="group" aria-label={`Reactions for ${item.name}'s review`}>
                        {REACTION_OPTIONS.map((rx) => {
                          const count = Number(reactions[rx.type] || 0);
                          const isActive = item.viewer_reaction === rx.type;
                          return (
                            <button
                              key={rx.type}
                              type="button"
                              className={`tm-rx-btn ${isActive ? 'is-active' : ''}`}
                              onClick={() => handleReact(item.id, rx.type)}
                              disabled={reactingId === item.id}
                              aria-label={`${rx.label} (${count})`}
                              aria-pressed={isActive}
                              title={rx.label}
                            >
                              <span aria-hidden="true">{rx.emoji}</span>
                              {count > 0 && <span className="tm-rx-count">{count}</span>}
                            </button>
                          );
                        })}
                      </div>

                      {publishedDate && (
                        <span className="tm-date">{publishedDate}</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {pagination.hasMore && (
              <div className="tm-load-more">
                <button
                  type="button"
                  className="tm-btn-secondary"
                  disabled={loadingMore}
                  onClick={() => loadPage((pagination.page || 1) + 1, true)}
                >
                  {loadingMore ? 'Loading more...' : 'Load More Reviews'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <ReviewModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
};

export default TestimonialsSection;
