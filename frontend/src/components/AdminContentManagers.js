import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import Modal from './Modal';
import { DESIGN_CATEGORIES } from '../pages/DesignGallery';
import { isValidImageOrUrl, resolveOgImageUrl, SITE_ORIGIN } from '../utils/seo';

const inputStyle = {
  width: '100%',
  padding: '0.72rem 0.9rem',
  borderRadius: '8px',
  border: '1px solid var(--border)',
  background: 'var(--bg-secondary)',
  color: 'var(--text-primary)',
  fontSize: '0.94rem',
};

const cardStyle = {
  padding: '1.15rem',
  borderRadius: '12px',
  background: 'var(--bg-secondary)',
  border: '1px solid var(--border)',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: '1rem',
};

/* ==================== ANALYTICS PANEL (REAL PRIVACY-SAFE DATA) ==================== */
export const AnalyticsPanel = () => {
  const [summary, setSummary] = useState({
    totals: { project_view: 0, live_demo_click: 0, github_click: 0, resume_download: 0, contact_submit: 0 },
    topProjects: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/analytics/summary')
      .then((res) => {
        if (res.data?.data) setSummary(res.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { label: 'Project Views', value: summary.totals.project_view },
    { label: 'Live Demo Clicks', value: summary.totals.live_demo_click },
    { label: 'GitHub Clicks', value: summary.totals.github_click },
    { label: 'Resume Downloads', value: summary.totals.resume_download },
    { label: 'Contact Submissions', value: summary.totals.contact_submit },
  ];

  return (
    <div>
      <div className="dashboard-header">
        <h1>Privacy-Conscious Analytics</h1>
        <p>Anonymous event totals only — no IPs, cookies, or personal visitor tracking.</p>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading analytics...</p>
      ) : (
        <>
          <div className="stats-grid" style={{ marginBottom: '2rem' }}>
            {cards.map((c) => (
              <div key={c.label} className="stat-card">
                <div className="stat-value">{c.value}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="recent-section">
            <h2>Top Projects by Engagement</h2>
            {summary.topProjects.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No project interactions recorded yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '0.65rem' }}>Project</th>
                      <th style={{ padding: '0.65rem' }}>Views</th>
                      <th style={{ padding: '0.65rem' }}>Live Demos</th>
                      <th style={{ padding: '0.65rem' }}>GitHub Clicks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.topProjects.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.65rem', fontWeight: 600 }}>{row.label}</td>
                        <td style={{ padding: '0.65rem' }}>{row.views}</td>
                        <td style={{ padding: '0.65rem' }}>{row.demo_clicks}</td>
                        <td style={{ padding: '0.65rem' }}>{row.github_clicks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

/* ==================== DESIGN GALLERY MANAGER ==================== */
export const DesignsManager = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    title: '', category: 'Logo Design', description: '', image_url: '', client_name: '', tools: '', display_order: 0, published: true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '' });

  const load = async () => {
    try {
      const { data } = await API.get('/content/designs/all');
      setItems(data.data || []);
    } catch (_) {}
  };

  useEffect(() => { load(); }, []);

  const reset = () => {
    setForm({ title: '', category: 'Logo Design', description: '', image_url: '', client_name: '', tools: '', display_order: 0, published: true });
    setImageFile(null);
    setEditingId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (imageFile) fd.append('image', imageFile);
      if (editingId) {
        await API.put(`/content/designs/${editingId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await API.post('/content/designs', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      reset();
      load();
      setModal({ isOpen: true, type: 'success', title: 'Saved', message: 'Design item saved successfully.' });
    } catch (err) {
      setModal({ isOpen: true, type: 'error', title: 'Error', message: err.response?.data?.message || 'Could not save design item.' });
    }
  };

  const remove = async (id) => {
    await API.delete(`/content/designs/${id}`);
    load();
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Graphic Design Gallery</h1>
        <p>Manage logos, branding, posters, UI/UX mockups, Photoshop &amp; Illustrator pieces.</p>
      </div>

      <form onSubmit={submit} className="form" style={{ marginBottom: '2rem' }}>
        <input style={inputStyle} placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <select style={inputStyle} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {DESIGN_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0] || null)} />
        <input style={inputStyle} placeholder="Or Image URL (https://...)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
        <input style={inputStyle} placeholder="Tools (e.g., Photoshop, Illustrator)" value={form.tools} onChange={(e) => setForm({ ...form, tools: e.target.value })} />
        <input style={inputStyle} placeholder="Client Name (optional)" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
        <textarea style={inputStyle} rows="3" placeholder="Short description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={Boolean(form.published)} onChange={(e) => setForm({ ...form, published: e.target.checked })} style={{ width: 'auto' }} />
          Published publicly
        </label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn-primary">{editingId ? 'Update Design' : 'Add Design'}</button>
          {editingId && <button type="button" className="btn-secondary" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {items.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No design items yet.</p> : items.map((item) => (
          <div key={item.id} style={cardStyle}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <img src={item.image_url} alt={item.title} style={{ width: 68, height: 52, objectFit: 'cover', borderRadius: 6 }} />
              <div>
                <strong>{item.title}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {item.category} · {item.published ? 'Published' : 'Draft'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-secondary" onClick={() => { setEditingId(item.id); setForm({ ...item, published: Boolean(item.published) }); }}>Edit</button>
              <button type="button" style={{ background: '#dc3545', color: '#fff', borderRadius: 6 }} onClick={() => remove(item.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <Modal isOpen={modal.isOpen} onClose={() => setModal({ ...modal, isOpen: false })} type={modal.type} title={modal.title} message={modal.message} />
    </div>
  );
};

/* ==================== SERVICES MANAGER ==================== */
export const ServicesManager = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', icon: '⚡', deliverables: '', display_order: 0, published: true });
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const { data } = await API.get('/content/services/all');
      setItems(data.data || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (editingId) await API.put(`/content/services/${editingId}`, form);
    else await API.post('/content/services', form);
    setForm({ title: '', description: '', icon: '⚡', deliverables: '', display_order: 0, published: true });
    setEditingId(null);
    load();
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Services</h1>
        <p>Publish only the services you actually offer. Each card links straight to the contact form.</p>
      </div>
      <form onSubmit={submit} className="form" style={{ marginBottom: '2rem' }}>
        <input style={inputStyle} placeholder="Service Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <input style={inputStyle} placeholder="Icon emoji (e.g., 💻, 🎨, 🗄️)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
        <textarea style={inputStyle} rows="3" placeholder="Description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        <textarea style={inputStyle} rows="2" placeholder="Deliverables (comma or line separated)" value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={Boolean(form.published)} onChange={(e) => setForm({ ...form, published: e.target.checked })} style={{ width: 'auto' }} />
          Published publicly
        </label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn-primary">{editingId ? 'Update Service' : 'Add Service'}</button>
          {editingId && <button type="button" className="btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>}
        </div>
      </form>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {items.map((item) => (
          <div key={item.id} style={cardStyle}>
            <div>
              <strong>{item.icon} {item.title}</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.published ? 'Published' : 'Draft'}</div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-secondary" onClick={() => { setEditingId(item.id); setForm({ ...item, published: Boolean(item.published) }); }}>Edit</button>
              <button type="button" style={{ background: '#dc3545', color: '#fff', borderRadius: 6 }} onClick={async () => { await API.delete(`/content/services/${item.id}`); load(); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== TIMELINE MANAGER ==================== */
export const TimelineManager = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ type: 'education', title: '', organization: '', period: '', description: '', display_order: 0, published: true });
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const { data } = await API.get('/content/timeline/all');
      setItems(data.data || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (editingId) await API.put(`/content/timeline/${editingId}`, form);
    else await API.post('/content/timeline', form);
    setForm({ type: 'education', title: '', organization: '', period: '', description: '', display_order: 0, published: true });
    setEditingId(null);
    load();
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Experience &amp; Education Timeline</h1>
        <p>Add verified education, experience, freelance milestones, certifications, and achievements.</p>
      </div>
      <form onSubmit={submit} className="form" style={{ marginBottom: '2rem' }}>
        <select style={inputStyle} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="education">Education</option>
          <option value="experience">Experience</option>
          <option value="freelance">Freelance Milestone</option>
          <option value="certification">Certification</option>
          <option value="achievement">Achievement</option>
        </select>
        <input style={inputStyle} placeholder="Title / Degree / Role *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <input style={inputStyle} placeholder="Organization / University" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
        <input style={inputStyle} placeholder="Period (e.g., 2022 – Present)" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} />
        <textarea style={inputStyle} rows="3" placeholder="Details" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={Boolean(form.published)} onChange={(e) => setForm({ ...form, published: e.target.checked })} style={{ width: 'auto' }} />
          Published publicly
        </label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn-primary">{editingId ? 'Update Entry' : 'Add Entry'}</button>
          {editingId && <button type="button" className="btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>}
        </div>
      </form>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {items.map((item) => (
          <div key={item.id} style={cardStyle}>
            <div>
              <strong>{item.title}</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {item.type} · {item.organization} · {item.period} · {item.published ? 'Published' : 'Draft'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-secondary" onClick={() => { setEditingId(item.id); setForm({ ...item, published: Boolean(item.published) }); }}>Edit</button>
              <button type="button" style={{ background: '#dc3545', color: '#fff', borderRadius: 6 }} onClick={async () => { await API.delete(`/content/timeline/${item.id}`); load(); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== TESTIMONIALS MANAGER ==================== */
export const TestimonialsManager = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', role: '', company: '', quote: '', project_title: '', rating: 5, published: true });
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const { data } = await API.get('/content/testimonials/all');
      setItems(data.data || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (editingId) await API.put(`/content/testimonials/${editingId}`, form);
    else await API.post('/content/testimonials', form);
    setForm({ name: '', role: '', company: '', quote: '', project_title: '', rating: 5, published: true });
    setEditingId(null);
    load();
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Client Testimonials</h1>
        <p>Publish genuine recommendations from clients and collaborators.</p>
      </div>
      <form onSubmit={submit} className="form" style={{ marginBottom: '2rem' }}>
        <input style={inputStyle} placeholder="Client Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input style={inputStyle} placeholder="Role (e.g., Founder, Product Lead)" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
        <input style={inputStyle} placeholder="Company / Organization" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        <input style={inputStyle} placeholder="Related Project (optional)" value={form.project_title} onChange={(e) => setForm({ ...form, project_title: e.target.value })} />
        <textarea style={inputStyle} rows="3" placeholder="Genuine quote *" value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} required />
        <select style={inputStyle} value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input type="checkbox" checked={Boolean(form.published)} onChange={(e) => setForm({ ...form, published: e.target.checked })} style={{ width: 'auto' }} />
          Published publicly
        </label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button type="submit" className="btn-primary">{editingId ? 'Update Testimonial' : 'Add Testimonial'}</button>
          {editingId && <button type="button" className="btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>}
        </div>
      </form>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {items.map((item) => (
          <div key={item.id} style={cardStyle}>
            <div>
              <strong>{item.name}</strong> ({item.rating}★) · {item.published ? 'Published' : 'Draft'}
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>“{item.quote}”</p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-secondary" onClick={() => { setEditingId(item.id); setForm({ ...item, published: Boolean(item.published) }); }}>Edit</button>
              <button type="button" style={{ background: '#dc3545', color: '#fff', borderRadius: 6 }} onClick={async () => { await API.delete(`/content/testimonials/${item.id}`); load(); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== AVAILABILITY, SOCIALS & SEO SETTINGS ==================== */
export const SiteSeoManager = () => {
  const [form, setForm] = useState({
    availability_status: 'open_opportunities',
    availability_note: '',
    contact_email: 'naniabdi2504@gmail.com',
    contact_phone: '+251925045213',
    contact_location: 'Ethiopia, DD',
    social_github: '',
    social_linkedin: '',
    social_twitter: '',
    seo_title: '',
    seo_description: '',
    seo_og_image: '',
    stats_years: 5,
    stats_projects: 30,
    stats_clients: 15,
    stats_technologies: 10,
  });
  const [modal, setModal] = useState({ isOpen: false, type: 'success', title: '', message: '' });
  const [saving, setSaving] = useState(false);
  const [ogPreviewError, setOgPreviewError] = useState(false);

  useEffect(() => {
    API.get('/content/settings').then((res) => {
      if (res.data?.data) setForm((prev) => ({ ...prev, ...res.data.data }));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setOgPreviewError(false);
  }, [form.seo_og_image]);

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidImageOrUrl(form.seo_og_image)) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Invalid Image URL',
        message: 'Open Graph Preview Image URL must be a full https:// URL or a root-relative path like /images/firomsa-portfolio-banner.png.',
      });
      return;
    }

    setSaving(true);
    try {
      await API.put('/content/settings', form);
      window.dispatchEvent(new CustomEvent('site-settings-updated', { detail: form }));
      setModal({ isOpen: true, type: 'success', title: 'Saved', message: 'Site settings, availability, and Open Graph metadata updated.' });
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message;
      let friendly = 'Failed to save settings. Previous saved values remain unchanged.';
      if (serverMsg) {
        friendly = serverMsg;
      } else if (status === 404) {
        friendly = 'Settings endpoint (/api/content/settings) returned 404. Please confirm your backend on Render has deployed the latest commit.';
      } else if (status === 401 || status === 403) {
        friendly = 'Your admin session is missing or expired. Please sign in again.';
      } else if (!err.response) {
        friendly = 'Could not reach the backend API. It may be waking up or blocked by CORS—please retry in a moment.';
      } else {
        friendly = `Failed to save settings (HTTP ${status}). Previous saved values remain unchanged.`;
      }
      setModal({ isOpen: true, type: 'error', title: 'Error', message: friendly });
    } finally {
      setSaving(false);
    }
  };

  const resolvedPreview = resolveOgImageUrl(form.seo_og_image);

  return (
    <div>
      <div className="dashboard-header">
        <h1>Availability, Social Links &amp; SEO</h1>
        <p>Control your live availability indicator, genuine social URLs, and default SEO/social tags.</p>
      </div>
      <form onSubmit={submit} className="form">
        <label style={{ fontWeight: 600 }}>Availability Status</label>
        <select style={inputStyle} value={form.availability_status} onChange={(e) => setForm({ ...form, availability_status: e.target.value })}>
          <option value="available_freelance">Available for Freelance</option>
          <option value="open_opportunities">Open to Opportunities</option>
          <option value="unavailable">Currently Unavailable</option>
        </select>
        <input style={inputStyle} placeholder="Optional availability note (e.g., Booking Q1 2027)" value={form.availability_note || ''} onChange={(e) => setForm({ ...form, availability_note: e.target.value })} />
        <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Contact &amp; Real Social Links</label>
        <input style={inputStyle} placeholder="Contact Email" value={form.contact_email || ''} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
        <input style={inputStyle} placeholder="Phone" value={form.contact_phone || ''} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
        <input style={inputStyle} placeholder="Location" value={form.contact_location || ''} onChange={(e) => setForm({ ...form, contact_location: e.target.value })} />
        <input style={inputStyle} placeholder="GitHub Profile URL (leave blank to hide)" value={form.social_github || ''} onChange={(e) => setForm({ ...form, social_github: e.target.value })} />
        <input style={inputStyle} placeholder="LinkedIn Profile URL (leave blank to hide)" value={form.social_linkedin || ''} onChange={(e) => setForm({ ...form, social_linkedin: e.target.value })} />
        <input style={inputStyle} placeholder="Twitter / X Profile URL (leave blank to hide)" value={form.social_twitter || ''} onChange={(e) => setForm({ ...form, social_twitter: e.target.value })} />
        <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Default SEO &amp; Social Banner Metadata</label>
        <input style={inputStyle} placeholder="SEO Title" value={form.seo_title || ''} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} />
        <textarea style={inputStyle} rows="2" placeholder="SEO Meta Description" value={form.seo_description || ''} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} />
        <input
          style={inputStyle}
          placeholder={`Open Graph Preview Image URL (e.g., ${SITE_ORIGIN}/images/firomsa-portfolio-banner.png)`}
          value={form.seo_og_image || ''}
          onChange={(e) => setForm({ ...form, seo_og_image: e.target.value })}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <small className="adm-muted" style={{ fontSize: '0.78rem' }}>
            Place your banner at <code>frontend/public/images/firomsa-portfolio-banner.png</code>. Note: LinkedIn, Facebook &amp; Telegram cache link previews and may take time to refresh after updates.
          </small>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
            onClick={() => setForm({ ...form, seo_og_image: `${SITE_ORIGIN}/images/firomsa-portfolio-banner.png` })}
          >
            Use Banner Path
          </button>
        </div>

        {/* Live Social Share Banner Preview */}
        <div style={{ marginTop: '0.5rem', padding: '0.85rem', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Open Graph Preview ({resolvedPreview})
          </div>
          {!ogPreviewError ? (
            <img
              src={resolvedPreview}
              alt="Open Graph banner preview"
              onError={() => setOgPreviewError(true)}
              style={{ width: '100%', maxWidth: 520, aspectRatio: '1200 / 630', objectFit: 'cover', borderRadius: 8, display: 'block', border: '1px solid var(--border)' }}
            />
          ) : (
            <div style={{ padding: '1rem', borderRadius: 8, border: '1px dashed rgba(239,68,68,0.45)', color: '#fca5a5', fontSize: '0.82rem' }}>
              Image could not be loaded yet from this URL. If using <code>/images/firomsa-portfolio-banner.png</code>, make sure the file exists in <code>frontend/public/images/</code> and is deployed.
            </div>
          )}
        </div>

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
      <Modal isOpen={modal.isOpen} onClose={() => setModal({ ...modal, isOpen: false })} type={modal.type} title={modal.title} message={modal.message} />
    </div>
  );
};

/* ==================== FEATURED PROJECTS SPOTLIGHT MANAGER ==================== */
export const FeaturedProjectsPanel = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const { data } = await API.get('/projects?all=1&limit=50');
      setProjects(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setFeatured = async (proj, makeFeatured) => {
    setSavingId(proj.id);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('title', proj.title || '');
      fd.append('description', proj.description || '');
      fd.append('tech_stack', proj.tech_stack || '');
      fd.append('github_link', proj.github_link || '');
      fd.append('live_link', proj.live_link || '');
      fd.append('image_url', proj.image_url || '');
      fd.append('slug', proj.slug || '');
      fd.append('is_featured', String(makeFeatured));
      fd.append('published', String(proj.published === undefined ? true : Boolean(proj.published)));
      fd.append('role', proj.role || '');
      fd.append('problem', proj.problem || '');
      fd.append('solution', proj.solution || '');
      fd.append('features', proj.features || '');
      fd.append('architecture', proj.architecture || '');
      fd.append('challenges', proj.challenges || '');
      fd.append('screenshots', proj.screenshots || '');
      fd.append('seo_title', proj.seo_title || '');
      fd.append('seo_description', proj.seo_description || '');

      await API.put(`/projects/${proj.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMsg(makeFeatured ? `"${proj.title}" is now the Featured Project.` : 'Removed featured status.');
      await load();
    } catch (_) {
      setMsg('Failed to update featured status.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Featured Projects</h1>
        <p>Select which project takes the full-width Spotlight showcase on your portfolio homepage and /projects page.</p>
      </div>

      {msg && <div className="adm-inline-banner">{msg}</div>}

      {loading ? (
        <p className="adm-muted">Loading projects...</p>
      ) : projects.length === 0 ? (
        <p className="adm-muted">No projects created yet.</p>
      ) : (
        <div className="adm-list">
          {projects.map((p) => {
            const featured = Boolean(p.is_featured);
            return (
              <div key={p.id} style={cardStyle}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  {p.image_url && (
                    <img src={p.image_url} alt={p.title} style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 8 }} />
                  )}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong>{p.title}</strong>
                      {featured && <span className="adm-badge adm-badge-cyan">Featured</span>}
                      <span className={`adm-badge ${p.published === 0 ? 'adm-badge-muted' : 'adm-badge-green'}`}>
                        {p.published === 0 ? 'Draft' : 'Published'}
                      </span>
                    </div>
                    <div className="adm-muted" style={{ fontSize: '0.8rem', marginTop: 2 }}>{p.tech_stack || 'No technologies listed'}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className={featured ? 'btn-secondary' : 'btn-primary'}
                  disabled={savingId === p.id}
                  onClick={() => setFeatured(p, !featured)}
                  style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', padding: '0.5rem 0.95rem' }}
                >
                  {savingId === p.id ? 'Saving...' : featured ? 'Unfeature' : 'Set as Featured'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ==================== RESUME / CV MANAGER ==================== */
export const ResumeManagerPanel = () => {
  const [profile, setProfile] = useState({ name: '', title: '', bio: '', resume_link: '' });
  const [meta, setMeta] = useState({ exists: false, sizeBytes: null, updated_at: null });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const load = async () => {
    const [p, m] = await Promise.allSettled([API.get('/profile'), API.get('/profile/resume-meta')]);
    if (p.status === 'fulfilled' && p.value.data?.data) {
      const d = p.value.data.data;
      setProfile({ name: d.name || '', title: d.title || '', bio: d.bio || '', resume_link: d.resume_link || '' });
    }
    if (m.status === 'fulfilled' && m.value.data?.data) setMeta(m.value.data.data);
  };

  useEffect(() => { load(); }, []);

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    setNotice({ type: '', text: '' });
    if (!f) return;
    if (f.type !== 'application/pdf') {
      setNotice({ type: 'error', text: 'Only PDF documents are allowed.' });
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setNotice({ type: 'error', text: 'PDF file must be 10 MB or smaller.' });
      return;
    }
    setFile(f);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotice({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('name', profile.name || 'Firomsa Abdi');
      fd.append('title', profile.title || 'Full Stack Developer');
      fd.append('bio', profile.bio || '');
      fd.append('resume_link', profile.resume_link || '');
      if (file) fd.append('resume_file', file);

      await API.put('/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setFile(null);
      setNotice({ type: 'success', text: 'Resume published successfully.' });
      load();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to update resume.' });
    } finally {
      setLoading(false);
    }
  };

  const resumeUrl = meta.resume_link || profile.resume_link || '';
  const sizeLabel = meta.sizeBytes ? `${(meta.sizeBytes / 1024).toFixed(1)} KB` : 'External / Remote';

  return (
    <div>
      <div className="dashboard-header">
        <h1>Resume / CV Manager</h1>
        <p>Upload, replace, preview, and publish your official PDF resume shown on the public /resume page.</p>
      </div>

      {notice.text && (
        <div className={`adm-inline-banner ${notice.type === 'error' ? 'is-error' : ''}`}>{notice.text}</div>
      )}

      <form onSubmit={handleSave} className="form" style={{ marginBottom: '1.75rem' }}>
        <label style={{ fontWeight: 600 }}>Upload PDF Resume (max 10 MB)</label>
        <input type="file" accept=".pdf,application/pdf" onChange={handleFile} />
        {file && <div className="adm-muted" style={{ fontSize: '0.82rem' }}>Selected: {file.name}</div>}
        <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Or External PDF Link</label>
        <input
          style={inputStyle}
          type="text"
          placeholder="https://..."
          value={profile.resume_link}
          onChange={(e) => setProfile({ ...profile, resume_link: e.target.value })}
        />
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Publishing...' : 'Publish Resume'}
          </button>
          {resumeUrl && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setProfile({ ...profile, resume_link: '' })}
            >
              Clear Link (click Publish to save)
            </button>
          )}
        </div>
      </form>

      {resumeUrl ? (
        <div className="recent-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h2 style={{ margin: 0 }}>Published Document Preview</h2>
              <span className="adm-muted" style={{ fontSize: '0.8rem' }}>
                Size: {sizeLabel}{meta.updated_at ? ` · Updated ${new Date(meta.updated_at).toLocaleDateString()}` : ''}
              </span>
            </div>
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ textDecoration: 'none', padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}>
              Open PDF ↗
            </a>
          </div>
          <iframe
            src={resumeUrl}
            title="Admin Resume PDF Preview"
            style={{ width: '100%', height: 480, borderRadius: 10, border: '1px solid var(--border)', background: '#fff' }}
          />
        </div>
      ) : (
        <p className="adm-muted">No resume PDF is currently published.</p>
      )}
    </div>
  );
};

/* ==================== AVAILABILITY STATUS PANEL ==================== */
export const AvailabilityPanel = () => {
  const [settings, setSettings] = useState(null);
  const [status, setStatus] = useState('open_opportunities');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    API.get('/content/settings').then((res) => {
      const d = res.data?.data || {};
      setSettings(d);
      setStatus(d.availability_status || 'open_opportunities');
      setNote(d.availability_note || '');
    }).catch(() => {});
  }, []);

  const options = [
    { value: 'available_freelance', label: 'Available for Freelance', desc: 'Displays green badge on Hero and Recruiter Brief.' },
    { value: 'open_opportunities', label: 'Open to Opportunities', desc: 'Displays cyan badge inviting roles and collaborations.' },
    { value: 'unavailable', label: 'Currently Unavailable', desc: 'Displays muted status while keeping your contact form open.' },
  ];

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await API.put('/content/settings', { ...(settings || {}), availability_status: status, availability_note: note });
      setMsg('Availability status updated live.');
    } catch (_) {
      setMsg('Failed to update availability status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Availability Status</h1>
        <p>Update the live availability indicator shown to clients and recruiters across your portfolio.</p>
      </div>

      {msg && <div className="adm-inline-banner">{msg}</div>}

      <form onSubmit={save} className="form">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {options.map((opt) => (
            <label
              key={opt.value}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '1rem',
                borderRadius: 12,
                cursor: 'pointer',
                border: status === opt.value ? '1px solid var(--cyan)' : '1px solid var(--border)',
                background: status === opt.value ? 'rgba(0, 229, 255, 0.08)' : 'var(--bg-secondary)',
              }}
            >
              <input
                type="radio"
                name="availability"
                checked={status === opt.value}
                onChange={() => setStatus(opt.value)}
                style={{ width: 'auto', marginTop: 4 }}
              />
              <div>
                <strong style={{ display: 'block' }}>{opt.label}</strong>
                <span className="adm-muted" style={{ fontSize: '0.82rem' }}>{opt.desc}</span>
              </div>
            </label>
          ))}
        </div>

        <input
          style={inputStyle}
          placeholder="Optional note (e.g., Booking projects for Q1 2027)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Update Availability'}
        </button>
      </form>
    </div>
  );
};

/* ==================== ABOUT ME IMAGE MANAGEMENT ==================== */
const ABOUT_ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ABOUT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export const AboutImageManager = () => {
  const [currentAboutImage, setCurrentAboutImage] = useState('');
  const [heroFallbackImage, setHeroFallbackImage] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [confirmRemove, setConfirmRemove] = useState(false);

  const load = async () => {
    try {
      const { data } = await API.get('/profile');
      const p = data?.data || {};
      setCurrentAboutImage(p.about_image || '');
      setHeroFallbackImage(p.profile_image || '');
    } catch (_) {}
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    setNotice({ type: '', text: '' });
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ABOUT_ALLOWED_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setPreviewUrl('');
      setNotice({ type: 'error', text: 'Invalid file format. Please choose a JPG, JPEG, PNG, or WEBP image.' });
      e.target.value = '';
      return;
    }

    if (file.size > ABOUT_MAX_BYTES) {
      setSelectedFile(null);
      setPreviewUrl('');
      setNotice({ type: 'error', text: 'File is too large. Maximum allowed size is 5 MB.' });
      e.target.value = '';
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setNotice({ type: 'error', text: 'Please select a new image before clicking Save / Update Image.' });
      return;
    }

    setLoading(true);
    setNotice({ type: '', text: '' });
    try {
      const fd = new FormData();
      fd.append('about_image', selectedFile);
      const { data } = await API.put('/profile/about-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCurrentAboutImage(data.about_image || '');
      setSelectedFile(null);
      if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
      setNotice({ type: 'success', text: 'About Me image updated successfully. Your homepage hero image was not changed.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to upload About Me image. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    setConfirmRemove(false);
    setLoading(true);
    setNotice({ type: '', text: '' });
    try {
      await API.delete('/profile/about-image');
      setCurrentAboutImage('');
      setSelectedFile(null);
      if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
      setNotice({ type: 'success', text: 'Custom About Me image removed. About Me now falls back to your default profile image.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to remove About Me image.',
      });
    } finally {
      setLoading(false);
    }
  };

  const displayedImage = previewUrl || currentAboutImage || heroFallbackImage;

  return (
    <section className="recent-section" style={{ marginTop: '2.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <h2 style={{ margin: 0 }}>About Me Image Management</h2>
        <span className={`adm-badge ${currentAboutImage ? 'adm-badge-cyan' : 'adm-badge-muted'}`}>
          {currentAboutImage ? 'Custom About Image Active' : 'Using Default Hero Image'}
        </span>
      </div>
      <p className="adm-muted" style={{ fontSize: '0.88rem', marginBottom: '1.25rem' }}>
        Upload a dedicated portrait for the <strong>About Me</strong> section without modifying your homepage hero image. Accepted formats: JPG, JPEG, PNG, WEBP (max 5 MB).
      </p>

      {notice.text && (
        <div className={`adm-inline-banner ${notice.type === 'error' ? 'is-error' : ''}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <div style={{ maxWidth: 240 }}>
          <div style={{ width: '100%', aspectRatio: '4 / 4.4', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {displayedImage ? (
              <img src={displayedImage} alt="About Me preview" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 18%' }} />
            ) : (
              <span className="adm-muted" style={{ fontSize: '0.84rem' }}>No image uploaded</span>
            )}
          </div>
          <small className="adm-muted" style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.76rem' }}>
            {previewUrl ? 'Preview of new image (not saved yet)' : currentAboutImage ? 'Active About Me image' : 'Fallback: Homepage Hero image'}
          </small>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <label htmlFor="about-image-file-input" style={{ fontWeight: 600, fontSize: '0.88rem' }}>
            Choose About Me Image
          </label>
          <input
            id="about-image-file-input"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={loading}
          />
          {selectedFile && (
            <small className="adm-muted" style={{ fontSize: '0.78rem' }}>
              Selected: {selectedFile.name} ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
            </small>
          )}

          <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
            <button type="submit" className="btn-primary" disabled={loading || !selectedFile}>
              {loading ? 'Saving...' : 'Save / Update Image'}
            </button>

            {previewUrl && (
              <button
                type="button"
                className="btn-secondary"
                disabled={loading}
                onClick={() => {
                  URL.revokeObjectURL(previewUrl);
                  setPreviewUrl('');
                  setSelectedFile(null);
                }}
              >
                Cancel Selection
              </button>
            )}

            {currentAboutImage && (
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmRemove(true)}
                style={{
                  background: 'transparent',
                  color: '#f87171',
                  border: '1px solid rgba(248, 113, 113, 0.45)',
                  borderRadius: 8,
                  padding: '0.6rem 1rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Remove Custom Image
              </button>
            )}
          </div>
        </div>
      </form>

      <Modal
        isOpen={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        type="confirm"
        title="Remove About Me Image"
        message="Remove your custom About Me image? Your About Me page will revert to your default Hero profile image. Your Hero image will not be affected."
        confirmText="Remove"
        onConfirm={handleRemove}
      />
    </section>
  );
};
