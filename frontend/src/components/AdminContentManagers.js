import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import Modal from './Modal';
import { DESIGN_CATEGORIES } from '../pages/DesignGallery';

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

  useEffect(() => {
    API.get('/content/settings').then((res) => {
      if (res.data?.data) setForm((prev) => ({ ...prev, ...res.data.data }));
    }).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await API.put('/content/settings', form);
      setModal({ isOpen: true, type: 'success', title: 'Saved', message: 'Site settings, availability, and SEO metadata updated.' });
    } catch (err) {
      setModal({ isOpen: true, type: 'error', title: 'Error', message: err.response?.data?.message || 'Failed to save settings.' });
    }
  };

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
        <label style={{ fontWeight: 600, marginTop: '0.5rem' }}>Default SEO Metadata</label>
        <input style={inputStyle} placeholder="SEO Title" value={form.seo_title || ''} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} />
        <textarea style={inputStyle} rows="2" placeholder="SEO Meta Description" value={form.seo_description || ''} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} />
        <input style={inputStyle} placeholder="Open Graph Preview Image URL" value={form.seo_og_image || ''} onChange={(e) => setForm({ ...form, seo_og_image: e.target.value })} />
        <button type="submit" className="btn-primary">Save Settings</button>
      </form>
      <Modal isOpen={modal.isOpen} onClose={() => setModal({ ...modal, isOpen: false })} type={modal.type} title={modal.title} message={modal.message} />
    </div>
  );
};
