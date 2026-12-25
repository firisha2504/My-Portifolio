import React, { useState, useEffect, useCallback } from 'react';
import API from '../utils/api';
import Modal from './Modal';
import { REACTION_OPTIONS } from './TestimonialsSection';
import './AdminTestimonialsManager.css';

const EMPTY_FORM = {
  name: '',
  email: '',
  company: '',
  position: '',
  project_name: '',
  photo_url: '',
  review_text: '',
  rating: '5',
  status: 'APPROVED',
  is_featured: false,
};

function statusBadgeClass(status) {
  switch (status) {
    case 'APPROVED': return 'atm-badge-green';
    case 'PENDING': return 'atm-badge-yellow';
    case 'REJECTED': return 'atm-badge-red';
    case 'DRAFT':
    default: return 'atm-badge-muted';
  }
}

const AdminTestimonialsManager = () => {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    draft: 0,
    featured: 0,
    reactions_total: 0,
    reactions_by_type: {},
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '', onConfirm: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (sourceFilter !== 'ALL') params.source = sourceFilter;
      if (search.trim()) params.search = search.trim();

      const { data } = await API.get('/admin/testimonials', { params });
      setItems(Array.isArray(data?.data) ? data.data : []);
      if (data?.stats) setStats(data.stats);
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Load Failed',
        message: err.response?.data?.message || 'Unable to load testimonials.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sourceFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setPhotoPreview('');
    setEditingId(null);
    setShowForm(false);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name || '',
      email: item.email || '',
      company: item.company || '',
      position: item.position || item.role || '',
      project_name: item.project_name || item.project_title || '',
      photo_url: item.photo_url || '',
      review_text: item.review_text || item.quote || '',
      rating: item.rating ? String(item.rating) : '',
      status: item.status || 'APPROVED',
      is_featured: Boolean(item.is_featured),
    });
    setPhotoFile(null);
    setPhotoPreview(item.photo_url || '');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setModal({ isOpen: true, type: 'error', title: 'File Too Large', message: 'Image must be 5 MB or smaller.' });
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.review_text.trim()) {
      setModal({ isOpen: true, type: 'error', title: 'Validation', message: 'Name and review text are required.' });
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('email', form.email.trim());
      fd.append('company', form.company.trim());
      fd.append('position', form.position.trim());
      fd.append('project_name', form.project_name.trim());
      fd.append('review_text', form.review_text.trim());
      fd.append('rating', form.rating);
      fd.append('status', form.status);
      fd.append('is_featured', String(form.is_featured));
      if (photoFile) {
        fd.append('photo', photoFile);
      } else {
        fd.append('photo_url', form.photo_url.trim());
      }

      if (editingId) {
        await API.put(`/admin/testimonials/${editingId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await API.post('/admin/testimonials', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      resetForm();
      await load();
      setModal({
        isOpen: true,
        type: 'success',
        title: editingId ? 'Updated' : 'Created',
        message: editingId ? 'Testimonial updated successfully.' : 'Testimonial created successfully.',
      });
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Unable to save testimonial.',
      });
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await API.patch(`/admin/testimonials/${id}/status`, { status });
      await load();
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Action Failed',
        message: err.response?.data?.message || 'Could not update status.',
      });
    }
  };

  const toggleFeatured = async (item) => {
    try {
      await API.patch(`/admin/testimonials/${item.id}/featured`, { is_featured: !item.is_featured });
      await load();
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Action Failed',
        message: err.response?.data?.message || 'Could not update featured state.',
      });
    }
  };

  const confirmDelete = (item) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Testimonial',
      message: `Permanently delete the testimonial from "${item.name}"? This also removes its reactions.`,
      onConfirm: async () => {
        try {
          await API.delete(`/admin/testimonials/${item.id}`);
          await load();
        } catch (err) {
          setModal({
            isOpen: true,
            type: 'error',
            title: 'Delete Failed',
            message: err.response?.data?.message || 'Unable to delete testimonial.',
          });
        }
      },
    });
  };

  return (
    <div className="atm-wrap">
      <div className="dashboard-header atm-header-row">
        <div>
          <h1>Testimonials &amp; Reactions</h1>
          <p>Approve client submissions, create testimonials manually, manage featured status, and monitor real reactions.</p>
        </div>
        <button
          type="button"
          className="btn-primary atm-btn-sm"
          onClick={() => {
            if (showForm) resetForm();
            else {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setPhotoFile(null);
              setPhotoPreview('');
              setShowForm(true);
            }
          }}
        >
          {showForm ? 'Close Form' : '+ Add Testimonial'}
        </button>
      </div>

      {/* Live Metrics */}
      <div className="adm-metrics-row">
        <div className="adm-metric-card">
          <span className="adm-metric-label">Total</span>
          <strong className="adm-metric-value">{stats.total}</strong>
          <small className="adm-metric-sub">{stats.featured} featured</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Pending Review</span>
          <strong className="adm-metric-value" style={{ color: stats.pending > 0 ? 'var(--accent)' : undefined }}>
            {stats.pending}
          </strong>
          <small className="adm-metric-sub">Awaiting approval</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Approved / Live</span>
          <strong className="adm-metric-value">{stats.approved}</strong>
          <small className="adm-metric-sub">{stats.draft} draft · {stats.rejected} rejected</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Total Reactions</span>
          <strong className="adm-metric-value">{stats.reactions_total}</strong>
          <small className="adm-metric-sub atm-rx-summary">
            {REACTION_OPTIONS.map((rx) => `${rx.emoji} ${stats.reactions_by_type?.[rx.type] || 0}`).join(' · ')}
          </small>
        </div>
      </div>

      {/* Admin Create / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="adm-card atm-form-card">
          <h2>{editingId ? 'Edit Testimonial' : 'Create Testimonial (Admin)'}</h2>
          <div className="atm-form-grid">
            <div className="atm-field">
              <label>Client Name *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="atm-field">
              <label>Private Email (optional)</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Never shown publicly" />
            </div>
            <div className="atm-field">
              <label>Company</label>
              <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div className="atm-field">
              <label>Position / Title</label>
              <input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
            </div>
            <div className="atm-field">
              <label>Project / Service</label>
              <input value={form.project_name} onChange={(e) => setForm({ ...form, project_name: e.target.value })} />
            </div>
            <div className="atm-field">
              <label>Star Rating (optional)</label>
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                <option value="">No Rating</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>
            <div className="atm-field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="APPROVED">Approved (Published Immediately)</option>
                <option value="DRAFT">Draft</option>
                <option value="PENDING">Pending Review</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div className="atm-field">
              <label>Photo URL or Upload (max 5 MB)</label>
              <div className="atm-photo-controls">
                <input
                  type="url"
                  placeholder="https://... (optional)"
                  value={form.photo_url}
                  onChange={(e) => {
                    setForm({ ...form, photo_url: e.target.value });
                    setPhotoFile(null);
                    setPhotoPreview(e.target.value);
                  }}
                  disabled={Boolean(photoFile)}
                />
                <label className="atm-upload-btn">
                  Upload
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handlePhotoChange} hidden />
                </label>
                {photoPreview && (
                  <button
                    type="button"
                    className="atm-btn-ghost atm-danger"
                    onClick={() => {
                      setForm({ ...form, photo_url: '' });
                      setPhotoFile(null);
                      setPhotoPreview('');
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {photoPreview && (
            <img src={photoPreview} alt="Avatar preview" className="atm-preview-img" />
          )}

          <div className="atm-field" style={{ marginTop: '0.85rem' }}>
            <label>Review Text *</label>
            <textarea
              rows="4"
              value={form.review_text}
              onChange={(e) => setForm({ ...form, review_text: e.target.value })}
              maxLength={1500}
              required
            />
          </div>

          <label className="atm-check">
            <input
              type="checkbox"
              checked={Boolean(form.is_featured)}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            />
            <span>Mark as Featured Testimonial</span>
          </label>

          <div className="atm-form-actions">
            <button type="button" className="atm-btn-ghost" onClick={resetForm}>
              Cancel
            </button>
            <button type="submit" className="btn-primary atm-btn-sm" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Testimonial'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="adm-card atm-list-card">
        <div className="atm-toolbar">
          <input
            type="text"
            placeholder="Search name, email, company, project, or review..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="atm-search"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="atm-select">
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="DRAFT">Draft</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="atm-select">
            <option value="ALL">All Sources</option>
            <option value="CLIENT">Client Submitted</option>
            <option value="ADMIN">Admin Created</option>
          </select>
        </div>

        {loading ? (
          <p className="adm-muted">Loading testimonials...</p>
        ) : items.length === 0 ? (
          <p className="adm-muted">No testimonials match the current filters.</p>
        ) : (
          <div className="atm-items">
            {items.map((item) => (
              <article key={item.id} className={`atm-item ${item.status === 'PENDING' ? 'is-pending' : ''}`}>
                <div className="atm-item-head">
                  <div className="atm-item-author">
                    {item.photo_url && (
                      <img src={item.photo_url} alt={item.name} className="atm-item-avatar" />
                    )}
                    <div>
                      <div className="atm-badges">
                        <strong>{item.name}</strong>
                        <span className={`atm-badge ${statusBadgeClass(item.status)}`}>
                          {item.status}
                        </span>
                        <span className={`atm-badge ${item.created_by === 'CLIENT' ? 'atm-badge-cyan' : 'atm-badge-muted'}`}>
                          {item.created_by === 'CLIENT' ? 'Client Submitted' : 'Admin Created'}
                        </span>
                        {item.is_featured && <span className="atm-badge atm-badge-yellow">Featured</span>}
                      </div>
                      <small className="adm-muted">
                        {[item.position, item.company, item.project_name].filter(Boolean).join(' · ') || 'No company/project specified'}
                        {item.email ? ` · ${item.email}` : ''}
                      </small>
                    </div>
                  </div>

                  <div className="atm-dates">
                    <span>Submitted {new Date(item.created_at).toLocaleDateString()}</span>
                    {item.approved_at && <span>Approved {new Date(item.approved_at).toLocaleDateString()}</span>}
                  </div>
                </div>

                {item.rating && (
                  <div className="atm-stars">{'★'.repeat(item.rating)}</div>
                )}

                <p className="atm-quote">“{item.review_text}”</p>

                <div className="atm-item-foot">
                  <div className="atm-rx-line">
                    {REACTION_OPTIONS.map((rx) => {
                      const c = item.reactions?.[rx.type] || 0;
                      return (
                        <span key={rx.type} className={c > 0 ? 'has-count' : ''}>
                          {rx.emoji} {c}
                        </span>
                      );
                    })}
                  </div>

                  <div className="atm-actions">
                    {item.status !== 'APPROVED' && (
                      <button
                        type="button"
                        className="atm-btn-ghost atm-approve"
                        onClick={() => updateStatus(item.id, 'APPROVED')}
                      >
                        Approve
                      </button>
                    )}
                    {item.status === 'PENDING' && (
                      <button
                        type="button"
                        className="atm-btn-ghost atm-danger"
                        onClick={() => updateStatus(item.id, 'REJECTED')}
                      >
                        Reject
                      </button>
                    )}
                    {item.status === 'APPROVED' && (
                      <button
                        type="button"
                        className="atm-btn-ghost"
                        onClick={() => updateStatus(item.id, 'DRAFT')}
                      >
                        Unpublish
                      </button>
                    )}
                    <button
                      type="button"
                      className="atm-btn-ghost"
                      onClick={() => toggleFeatured(item)}
                    >
                      {item.is_featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button type="button" className="atm-btn-ghost" onClick={() => openEdit(item)}>
                      Edit
                    </button>
                    <button type="button" className="atm-btn-ghost atm-danger" onClick={() => confirmDelete(item)}>
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onConfirm={modal.onConfirm}
        confirmText={modal.type === 'confirm' ? 'Delete' : 'OK'}
      />
    </div>
  );
};

export default AdminTestimonialsManager;
