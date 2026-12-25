import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import API from '../utils/api';
import Modal from '../components/Modal';
import FSLogo from '../components/FSLogo';
import {
  AnalyticsPanel,
  DesignsManager,
  ServicesManager,
  TimelineManager,
  SiteSeoManager,
  FeaturedProjectsPanel,
  ResumeManagerPanel,
  AvailabilityPanel,
  AboutImageManager,
} from '../components/AdminContentManagers';
import GitHubAdminManager from '../components/GitHubAdminManager';
import AdminTestimonialsManager from '../components/AdminTestimonialsManager';
import './Dashboard.css';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard Overview',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/projects': 'Projects',
  '/dashboard/featured': 'Featured Projects',
  '/dashboard/github': 'GitHub Integration',
  '/dashboard/designs': 'Graphic Design Gallery',
  '/dashboard/skills': 'Technologies',
  '/dashboard/resume': 'Resume / CV',
  '/dashboard/timeline': 'Experience & Education',
  '/dashboard/services': 'Services',
  '/dashboard/testimonials': 'Testimonials',
  '/dashboard/availability': 'Availability',
  '/dashboard/contacts': 'Contact Messages',
  '/dashboard/profile': 'Profile',
  '/dashboard/site-seo': 'Site & SEO',
  '/dashboard/settings': 'Settings',
};

const Dashboard = ({ theme, toggleTheme }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch (_) {
      return {};
    }
  })();

  useEffect(() => {
    API.get('/contacts')
      .then((res) => {
        const list = res.data?.data || [];
        setUnreadCount(list.filter((m) => !m.is_read).length);
      })
      .catch(() => {});
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  const isExactOrSub = (path) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname === path || location.pathname.startsWith(path + '/');

  const closeMobile = () => setSidebarOpen(false);
  const currentTitle = PAGE_TITLES[location.pathname] || 'Dashboard';

  return (
    <div className="dashboard adm-shell">
      {sidebarOpen && <div className="adm-sidebar-backdrop" onClick={closeMobile} aria-hidden="true" />}

      <aside className={`dashboard-sidebar adm-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="adm-sidebar-brand">
          <FSLogo size={32} />
          <div>
            <strong>Firomsa<span style={{ color: 'var(--cyan)' }}>.dev</span></strong>
            <small>Admin Console</small>
          </div>
        </div>

        <nav className="adm-nav" aria-label="Admin navigation">
          <div className="adm-nav-group">Workspace</div>
          <Link to="/dashboard" onClick={closeMobile} className={isExactOrSub('/dashboard') ? 'active' : ''}>
            Overview
          </Link>
          <Link to="/dashboard/analytics" onClick={closeMobile} className={isExactOrSub('/dashboard/analytics') ? 'active' : ''}>
            Analytics
          </Link>

          <div className="adm-nav-group">Portfolio</div>
          <Link to="/dashboard/projects" onClick={closeMobile} className={isExactOrSub('/dashboard/projects') ? 'active' : ''}>
            Projects
          </Link>
          <Link to="/dashboard/featured" onClick={closeMobile} className={isExactOrSub('/dashboard/featured') ? 'active' : ''}>
            Featured Projects
          </Link>
          <Link to="/dashboard/github" onClick={closeMobile} className={isExactOrSub('/dashboard/github') ? 'active' : ''}>
            GitHub Integration
          </Link>
          <Link to="/dashboard/designs" onClick={closeMobile} className={isExactOrSub('/dashboard/designs') ? 'active' : ''}>
            Graphic Design Gallery
          </Link>
          <Link to="/dashboard/skills" onClick={closeMobile} className={isExactOrSub('/dashboard/skills') ? 'active' : ''}>
            Technologies
          </Link>

          <div className="adm-nav-group">Profile &amp; Brand</div>
          <Link to="/dashboard/resume" onClick={closeMobile} className={isExactOrSub('/dashboard/resume') ? 'active' : ''}>
            Resume / CV
          </Link>
          <Link to="/dashboard/timeline" onClick={closeMobile} className={isExactOrSub('/dashboard/timeline') ? 'active' : ''}>
            Experience &amp; Education
          </Link>
          <Link to="/dashboard/services" onClick={closeMobile} className={isExactOrSub('/dashboard/services') ? 'active' : ''}>
            Services
          </Link>
          <Link to="/dashboard/testimonials" onClick={closeMobile} className={isExactOrSub('/dashboard/testimonials') ? 'active' : ''}>
            Testimonials
          </Link>
          <Link to="/dashboard/availability" onClick={closeMobile} className={isExactOrSub('/dashboard/availability') ? 'active' : ''}>
            Availability
          </Link>

          <div className="adm-nav-group">Inbox &amp; System</div>
          <Link to="/dashboard/contacts" onClick={closeMobile} className={isExactOrSub('/dashboard/contacts') ? 'active' : ''}>
            <span>Contact Messages</span>
            {unreadCount > 0 && <span className="adm-unread-pill">{unreadCount}</span>}
          </Link>
          <Link to="/dashboard/profile" onClick={closeMobile} className={isExactOrSub('/dashboard/profile') ? 'active' : ''}>
            Profile Info
          </Link>
          <Link to="/dashboard/site-seo" onClick={closeMobile} className={isExactOrSub('/dashboard/site-seo') ? 'active' : ''}>
            Site &amp; SEO
          </Link>
          <Link to="/dashboard/settings" onClick={closeMobile} className={isExactOrSub('/dashboard/settings') ? 'active' : ''}>
            Settings
          </Link>
        </nav>

        <div className="sidebar-footer adm-sidebar-footer">
          <Link to="/" className="adm-view-site-link">
            ↗ View Public Site
          </Link>
          <button type="button" onClick={handleLogout} className="btn-logout">
            Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-content adm-main">
        {/* Sticky Admin Top Bar */}
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-toggle"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle admin sidebar"
            >
              ☰
            </button>
            <div>
              <div className="adm-breadcrumb">
                <Link to="/dashboard">Dashboard</Link>
                {location.pathname !== '/dashboard' && (
                  <>
                    <span>/</span>
                    <span>{currentTitle}</span>
                  </>
                )}
              </div>
              <div className="adm-topbar-title">{currentTitle}</div>
            </div>
          </div>

          <div className="adm-topbar-right">
            <Link to="/dashboard/contacts" className="adm-top-icon-btn" title="Contact Messages">
              <span>✉</span>
              {unreadCount > 0 && <span className="adm-top-dot">{unreadCount}</span>}
            </Link>

            {toggleTheme && (
              <button
                type="button"
                className="adm-top-icon-btn"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                title="Toggle color theme"
              >
                {theme === 'light' ? '🌙' : '☀️'}
              </button>
            )}

            <div className="adm-account-chip">
              <span className="adm-avatar-circle">{(user.username || 'A')[0].toUpperCase()}</span>
              <div className="adm-account-meta">
                <strong>{user.username || 'admin'}</strong>
                <small>{user.role || 'admin'}</small>
              </div>
            </div>
          </div>
        </header>

        <div className="adm-body">
          <Routes>
            <Route path="/" element={<DashboardOverview />} />
            <Route path="/profile" element={<ProfileManager />} />
            <Route path="/projects" element={<ProjectsManager />} />
            <Route path="/featured" element={<FeaturedProjectsPanel />} />
            <Route path="/github" element={<GitHubAdminManager />} />
            <Route path="/skills" element={<SkillsManager />} />
            <Route path="/contacts" element={<ContactsManager />} />
            <Route path="/designs" element={<DesignsManager />} />
            <Route path="/resume" element={<ResumeManagerPanel />} />
            <Route path="/services" element={<ServicesManager />} />
            <Route path="/timeline" element={<TimelineManager />} />
            <Route path="/testimonials" element={<AdminTestimonialsManager />} />
            <Route path="/availability" element={<AvailabilityPanel />} />
            <Route path="/analytics" element={<AnalyticsPanel />} />
            <Route path="/site-seo" element={<SiteSeoManager />} />
            <Route path="/settings" element={<AdminSettings />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

const DashboardOverview = () => {
  const [data, setData] = useState({
    totalProjects: 0,
    publishedProjects: 0,
    featuredProjects: 0,
    designItems: 0,
    resumeDownloads: 0,
    totalMessages: 0,
    unreadMessages: 0,
    recentProjects: [],
    recentMessages: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [projRes, msgRes, designRes, analyticsRes] = await Promise.allSettled([
          API.get('/projects?all=1&limit=50'),
          API.get('/contacts'),
          API.get('/content/designs/all'),
          API.get('/analytics/summary'),
        ]);

        const projects = projRes.status === 'fulfilled' ? (projRes.value.data?.data || []) : [];
        const messages = msgRes.status === 'fulfilled' ? (msgRes.value.data?.data || []) : [];
        const designs = designRes.status === 'fulfilled' ? (designRes.value.data?.data || []) : [];
        const resumeDownloads = analyticsRes.status === 'fulfilled'
          ? (analyticsRes.value.data?.data?.totals?.resume_download || 0)
          : 0;

        setData({
          totalProjects: projects.length,
          publishedProjects: projects.filter((p) => p.published !== 0 && p.published !== false).length,
          featuredProjects: projects.filter((p) => Boolean(p.is_featured)).length,
          designItems: designs.length,
          resumeDownloads,
          totalMessages: messages.length,
          unreadMessages: messages.filter((m) => !m.is_read).length,
          recentProjects: projects.slice(0, 5),
          recentMessages: messages.slice(0, 5),
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const metrics = [
    { label: 'Total Projects', value: data.totalProjects, sub: `${data.publishedProjects} published` },
    { label: 'Featured', value: data.featuredProjects, sub: 'Spotlight banner' },
    { label: 'Design Items', value: data.designItems, sub: 'Gallery entries' },
    { label: 'Resume Downloads', value: data.resumeDownloads, sub: 'Tracked PDF clicks' },
    { label: 'Contact Messages', value: data.totalMessages, sub: `${data.unreadMessages} unread` },
  ];

  return (
    <div>
      <div className="dashboard-header">
        <h1>Portfolio Overview</h1>
        <p>Live counts directly from your database—no placeholder or simulated statistics.</p>
      </div>

      {loading ? (
        <p className="adm-muted">Loading overview...</p>
      ) : (
        <>
          <div className="adm-metrics-row">
            {metrics.map((m) => (
              <div key={m.label} className="adm-metric-card">
                <span className="adm-metric-label">{m.label}</span>
                <strong className="adm-metric-value">{m.value}</strong>
                <small className="adm-metric-sub">{m.sub}</small>
              </div>
            ))}
          </div>

          <div className="adm-overview-grid">
            {/* Project Publishing Status */}
            <section className="adm-card">
              <div className="adm-card-head">
                <h2>Project Publishing Status</h2>
                <Link to="/dashboard/projects">Manage →</Link>
              </div>
              {data.recentProjects.length === 0 ? (
                <p className="adm-muted">No projects added yet.</p>
              ) : (
                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Project</th>
                        <th>Status</th>
                        <th>Spotlight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentProjects.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.title}</strong></td>
                          <td>
                            <span className={`adm-badge ${p.published === 0 ? 'adm-badge-muted' : 'adm-badge-green'}`}>
                              {p.published === 0 ? 'Draft' : 'Published'}
                            </span>
                          </td>
                          <td>
                            {p.is_featured ? (
                              <span className="adm-badge adm-badge-cyan">Featured</span>
                            ) : (
                              <span className="adm-muted">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Latest Contact Messages */}
            <section className="adm-card">
              <div className="adm-card-head">
                <h2>Latest Contact Messages</h2>
                <Link to="/dashboard/contacts">Open Inbox →</Link>
              </div>
              {data.recentMessages.length === 0 ? (
                <p className="adm-muted">No messages yet.</p>
              ) : (
                <div className="adm-inbox-preview">
                  {data.recentMessages.map((msg) => (
                    <div key={msg.id} className="adm-inbox-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <strong>{msg.name}</strong>
                          {!msg.is_read && <span className="adm-badge adm-badge-cyan">New</span>}
                        </div>
                        <small className="adm-muted">{msg.subject || msg.message?.slice(0, 56)}</small>
                      </div>
                      <span className="adm-muted" style={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                        {msg.created_at ? new Date(msg.created_at).toLocaleDateString() : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="adm-card" style={{ marginTop: '1.25rem' }}>
            <h2 style={{ margin: '0 0 0.9rem', fontSize: '1rem' }}>Quick Actions</h2>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Link to="/dashboard/projects" className="btn-primary adm-qa-btn">+ Manage Projects</Link>
              <Link to="/dashboard/designs" className="btn-secondary adm-qa-btn">+ Upload Artwork</Link>
              <Link to="/dashboard/resume" className="btn-secondary adm-qa-btn">Update Resume PDF</Link>
              <Link to="/dashboard/availability" className="btn-secondary adm-qa-btn">Change Availability</Link>
              <Link to="/dashboard/testimonials" className="btn-secondary adm-qa-btn">Publish Testimonial</Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

const ProfileManager = () => {
  const [profile, setProfile] = useState({ name: '', title: '', bio: '', resume_link: '' });
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeFileName, setResumeFileName] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await API.get('/profile');
      if (data.data) {
        setProfile({
          name: data.data.name || '',
          title: data.data.title || '',
          bio: data.data.bio || '',
          resume_link: data.data.resume_link || ''
        });
        setImagePreview(data.data.profile_image);
        // Extract filename from resume URL if exists
        if (data.data.resume_link) {
          const urlParts = data.data.resume_link.split('/');
          const filename = urlParts[urlParts.length - 1];
          setResumeFileName(filename);
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setModal({
          isOpen: true,
          type: 'error',
          title: 'File Too Large',
          message: 'Image size should be less than 10MB.'
        });
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResumeChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setModal({
          isOpen: true,
          type: 'error',
          title: 'File Too Large',
          message: 'Resume file size should be less than 10MB.'
        });
        return;
      }
      if (file.type !== 'application/pdf') {
        setModal({
          isOpen: true,
          type: 'error',
          title: 'Invalid File Type',
          message: 'Only PDF files are allowed for resume.'
        });
        return;
      }
      setResumeFile(file);
      setResumeFileName(file.name);
    }
  };

  const handleRemoveResume = () => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Remove Resume',
      message: 'Are you sure you want to remove the resume? This will clear both uploaded file and link.',
      onConfirm: () => {
        setResumeFile(null);
        setResumeFileName('');
        setProfile({...profile, resume_link: ''});
        setModal({
          isOpen: true,
          type: 'info',
          title: 'Resume Removed',
          message: 'Resume has been removed. Click "Update Profile" to save changes.'
        });
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', profile.name);
      formData.append('title', profile.title);
      formData.append('bio', profile.bio || '');
      formData.append('resume_link', profile.resume_link || '');
      
      if (imageFile) {
        formData.append('profile_image', imageFile);
      }

      if (resumeFile) {
        formData.append('resume_file', resumeFile);
      }

      console.log('Submitting profile update...');
      console.log('FormData contents:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await API.put('/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      console.log('Response:', response);
      
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Success!',
        message: 'Profile updated successfully!'
      });
      setImageFile(null);
      setResumeFile(null);
      fetchProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      console.error('Error response:', error.response);
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || error.message || 'Failed to update profile. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Manage Profile</h1>
        <p>Update your portfolio information</p>
      </div>
      <form onSubmit={handleSubmit} className="form">
        <div className="profile-image-section">
          <div className="image-preview-container">
            {imagePreview ? (
              <img src={imagePreview} alt="Profile" className="profile-image-preview" />
            ) : (
              <div className="profile-image-placeholder">
                <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              </div>
            )}
          </div>
          <div className="image-upload-controls">
            <label htmlFor="profile-image-upload" className="btn-secondary" style={{ cursor: 'pointer', display: 'inline-block' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', marginRight: '8px' }}>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              Upload Image
            </label>
            <input
              id="profile-image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'none' }}
            />
            <p className="image-hint">Max size: 10MB. Recommended: 400x400px</p>
          </div>
        </div>
        
        <input 
          type="text" 
          placeholder="Name *" 
          value={profile.name} 
          onChange={(e) => setProfile({...profile, name: e.target.value})} 
          required 
        />
        <input 
          type="text" 
          placeholder="Title *" 
          value={profile.title} 
          onChange={(e) => setProfile({...profile, title: e.target.value})} 
          required 
        />
        <textarea 
          placeholder="Bio" 
          value={profile.bio} 
          onChange={(e) => setProfile({...profile, bio: e.target.value})} 
          rows="5" 
        />
        
        <div className="resume-upload-section" style={{ marginTop: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: '600' }}>
            Resume (PDF)
          </label>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <label htmlFor="resume-upload" className="btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="12" y1="18" x2="12" y2="12"/>
                <line x1="9" y1="15" x2="15" y2="15"/>
              </svg>
              {resumeFile ? 'Change PDF' : (resumeFileName ? 'Change PDF' : 'Upload PDF')}
            </label>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleResumeChange}
              style={{ display: 'none' }}
            />
            {resumeFileName && (
              <>
                <span style={{ color: 'var(--accent)', fontSize: '0.9rem' }}>
                  📄 {resumeFileName}
                </span>
                <button 
                  type="button"
                  onClick={handleRemoveResume}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#ff4444',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '6px',
                    border: '1px solid #ff4444',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    transition: 'all 0.3s ease'
                  }}
                >
                  Remove
                </button>
              </>
            )}
          </div>
          <p className="resume-hint" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Upload your resume as PDF (max 10MB) or enter a link below
          </p>
        </div>
        
        <input 
          type="text" 
          placeholder="Or Resume Link (https://...)" 
          value={profile.resume_link} 
          onChange={(e) => setProfile({...profile, resume_link: e.target.value})} 
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Updating...' : 'Update Profile'}
        </button>
      </form>
      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onConfirm={modal.onConfirm}
        confirmText={modal.type === 'confirm' ? 'Remove' : 'OK'}
      />

      {/* Separate About Me Image Management (does not modify Hero profile image) */}
      <AboutImageManager />
    </div>
  );
};

const ProjectsManager = () => {
  const [projects, setProjects] = useState([]);
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '', onConfirm: null });
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const emptyProjectForm = {
    title: '',
    slug: '',
    description: '',
    tech_stack: '',
    github_link: '',
    live_link: '',
    image_url: '',
    is_featured: false,
    published: true,
    role: '',
    problem: '',
    solution: '',
    features: '',
    architecture: '',
    challenges: '',
    screenshots: '',
    seo_title: '',
    seo_description: '',
  };
  const [formData, setFormData] = useState(emptyProjectForm);
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [githubRepos, setGithubRepos] = useState([]);

  useEffect(() => {
    fetchProjects();
    API.get('/github/admin/overview')
      .then((res) => {
        const list = res.data?.data?.repos || [];
        if (Array.isArray(list)) setGithubRepos(list);
      })
      .catch(() => {});
  }, []);

  const fetchProjects = async () => {
    try {
      const { data } = await API.get('/projects?all=1&limit=50');
      setProjects(data.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setModal({
          isOpen: true,
          type: 'error',
          title: 'File Too Large',
          message: 'Image size should be less than 10MB.'
        });
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const startEdit = (project) => {
    setEditingProject(project.id);
    setFormData({
      title: project.title || '',
      slug: project.slug || '',
      description: project.description || '',
      tech_stack: project.tech_stack || '',
      github_link: project.github_link || '',
      live_link: project.live_link || '',
      image_url: project.image_url || '',
      is_featured: Boolean(project.is_featured),
      published: project.published === undefined ? true : Boolean(project.published),
      role: project.role || '',
      problem: project.problem || '',
      solution: project.solution || '',
      features: project.features || '',
      architecture: project.architecture || '',
      challenges: project.challenges || '',
      screenshots: project.screenshots || '',
      seo_title: project.seo_title || '',
      seo_description: project.seo_description || '',
    });
    setImagePreview(project.image_url);
    setShowAddForm(false);
  };

  const cancelEdit = () => {
    setEditingProject(null);
    setFormData(emptyProjectForm);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const submitData = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (key === 'image_url') return;
        submitData.append(key, typeof val === 'boolean' ? String(val) : (val || ''));
      });
      
      if (imageFile) {
        submitData.append('image', imageFile);
      } else if (formData.image_url) {
        submitData.append('image_url', formData.image_url);
      }

      if (editingProject) {
        // Update existing project
        await API.put(`/projects/${editingProject}`, submitData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setModal({
          isOpen: true,
          type: 'success',
          title: 'Project Updated!',
          message: 'Your project has been updated successfully.'
        });
        cancelEdit();
      } else {
        // Create new project
        await API.post('/projects', submitData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setModal({
          isOpen: true,
          type: 'success',
          title: 'Project Added!',
          message: 'Your project has been added successfully.'
        });
        setShowAddForm(false);
      }
      
      setFormData({
        title: '',
        description: '',
        tech_stack: '',
        github_link: '',
        live_link: '',
        image_url: ''
      });
      setImageFile(null);
      setImagePreview(null);
      fetchProjects();
    } catch (error) {
      setModal({
        isOpen: true,
        type: 'error',
        title: editingProject ? 'Failed to Update' : 'Failed to Add',
        message: error.response?.data?.message || `Failed to ${editingProject ? 'update' : 'add'} project. Please try again.`
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (id) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Project',
      message: 'Are you sure you want to delete this project? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await API.delete(`/projects/${id}`);
          setModal({
            isOpen: true,
            type: 'success',
            title: 'Deleted!',
            message: 'Project deleted successfully.'
          });
          fetchProjects();
        } catch (error) {
          setModal({
            isOpen: true,
            type: 'error',
            title: 'Error',
            message: 'Failed to delete project. Please try again.'
          });
        }
      }
    });
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Manage Projects</h1>
        <p>View and manage your portfolio projects</p>
      </div>

      {!editingProject && (
        <div style={{ marginBottom: '2rem' }}>
          <button 
            className="btn-primary" 
            onClick={() => {
              setShowAddForm(!showAddForm);
              if (showAddForm) {
                setFormData({
                  title: '',
                  description: '',
                  tech_stack: '',
                  github_link: '',
                  live_link: '',
                  image_url: ''
                });
                setImageFile(null);
                setImagePreview(null);
              }
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            {showAddForm ? 'Cancel' : 'Add New Project'}
          </button>
        </div>
      )}

      {(showAddForm || editingProject) && (
        <form onSubmit={handleSubmit} className="form" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--accent)' }}>
            {editingProject ? 'Edit Project' : 'Add New Project'}
          </h3>
          
          <div className="project-image-upload">
            {imagePreview && (
              <div style={{ marginBottom: '1rem' }}>
                <img src={imagePreview} alt="Preview" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '8px' }} />
              </div>
            )}
            <label htmlFor="project-image-upload" className="btn-secondary" style={{ cursor: 'pointer', display: 'inline-block', marginBottom: '1rem' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ display: 'inline', marginRight: '8px' }}>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
              {imageFile ? 'Change Image' : (imagePreview ? 'Change Image' : 'Upload Image')}
            </label>
            <input
              id="project-image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              style={{ display: 'none' }}
            />
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.5rem 0 1rem' }}>
              Or enter image URL below (max 10MB)
            </p>
          </div>

          <input
            type="text"
            name="title"
            placeholder="Project Title *"
            value={formData.title}
            onChange={handleChange}
            required
          />
          <textarea
            name="description"
            placeholder="Project Description *"
            value={formData.description}
            onChange={handleChange}
            rows="4"
            required
          />
          <input
            type="text"
            name="tech_stack"
            placeholder="Tech Stack (e.g., React, Node.js, MySQL)"
            value={formData.tech_stack}
            onChange={handleChange}
          />
          {githubRepos.length > 0 && (
            <select
              aria-label="Link to GitHub repository"
              value={
                githubRepos.find((r) => r.html_url === formData.github_link)?.html_url || ''
              }
              onChange={(e) => {
                if (e.target.value) {
                  setFormData((prev) => ({ ...prev, github_link: e.target.value }));
                }
              }}
              style={{
                padding: '0.72rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: '0.92rem',
              }}
            >
              <option value="">Link to a synced GitHub repo (optional)...</option>
              {githubRepos.map((repo) => (
                <option key={repo.id || repo.name} value={repo.html_url}>
                  {repo.name} {repo.language ? `(${repo.language})` : ''}
                </option>
              ))}
            </select>
          )}
          <input
            type="url"
            name="github_link"
            placeholder="GitHub Link (https://...)"
            value={formData.github_link}
            onChange={handleChange}
          />
          <input
            type="url"
            name="live_link"
            placeholder="Live Demo Link (https://...)"
            value={formData.live_link}
            onChange={handleChange}
          />
          <input
            type="url"
            name="image_url"
            placeholder="Or paste Project Image URL (https://...)"
            value={formData.image_url}
            onChange={handleChange}
            disabled={imageFile !== null}
          />
          <input
            type="text"
            name="slug"
            placeholder="Custom URL Slug (e.g., teamflow-crm — auto-generated if empty)"
            value={formData.slug}
            onChange={handleChange}
          />
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', padding: '0.4rem 0' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(formData.is_featured)}
                onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                style={{ width: 'auto' }}
              />
              Featured Project (Spotlight Banner)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(formData.published)}
                onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                style={{ width: 'auto' }}
              />
              Published Publicly
            </label>
          </div>
          <details style={{ margin: '0.5rem 0 1rem' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--cyan)', fontWeight: 600, marginBottom: '0.75rem' }}>
              Case Study &amp; SEO Details (Optional)
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input type="text" name="role" placeholder="My Role (e.g., Full Stack Developer)" value={formData.role} onChange={handleChange} />
              <textarea name="problem" placeholder="Problem Being Solved" rows="2" value={formData.problem} onChange={handleChange} />
              <textarea name="solution" placeholder="Solution Overview" rows="2" value={formData.solution} onChange={handleChange} />
              <textarea name="features" placeholder="Main Features (one per line or comma separated)" rows="3" value={formData.features} onChange={handleChange} />
              <textarea name="architecture" placeholder="Architecture & Database Overview" rows="2" value={formData.architecture} onChange={handleChange} />
              <textarea name="challenges" placeholder="Technical Challenges & Solutions" rows="2" value={formData.challenges} onChange={handleChange} />
              <textarea name="screenshots" placeholder="Additional Screenshot URLs (one per line)" rows="2" value={formData.screenshots} onChange={handleChange} />
              <input type="text" name="seo_title" placeholder="Custom SEO Title" value={formData.seo_title} onChange={handleChange} />
              <textarea name="seo_description" placeholder="Custom SEO Description" rows="2" value={formData.seo_description} onChange={handleChange} />
            </div>
          </details>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 1 }}>
              {loading ? (editingProject ? 'Updating...' : 'Adding...') : (editingProject ? 'Update Project' : 'Add Project')}
            </button>
            {editingProject && (
              <button type="button" onClick={cancelEdit} className="btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div className="projects-list">
        {projects.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <p>No projects yet. Click "Add New Project" to get started!</p>
          </div>
        ) : (
          projects.map(p => (
            <div key={p.id} className="project-item">
              <div style={{ flex: 1 }}>
                <h3>{p.title}</h3>
                <p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem'}}>
                  {p.description}
                </p>
                {p.tech_stack && (
                  <p style={{color: 'var(--accent)', fontSize: '0.85rem', marginTop: '0.5rem'}}>
                    {p.tech_stack}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button 
                  onClick={() => startEdit(p)} 
                  className="btn-edit"
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--accent)',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid var(--accent)',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    fontWeight: '600'
                  }}
                >
                  Edit
                </button>
                <button 
                  onClick={() => deleteProject(p.id)}
                  style={{
                    backgroundColor: '#ff4444',
                    color: 'white',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    fontWeight: '600'
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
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

const ContactsManager = () => {
  const [contacts, setContacts] = useState([]);
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  const [replyModal, setReplyModal] = useState({ isOpen: false, contact: null, message: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const { data } = await API.get('/contacts');
      setContacts(data.data);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    }
  };

  const handleReply = (contact) => {
    setReplyModal({
      isOpen: true,
      contact: contact,
      message: `Hi ${contact.name},\n\nThank you for reaching out!\n\n`
    });
  };

  const sendReply = async () => {
    if (!replyModal.message.trim()) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Empty Message',
        message: 'Please write a reply message.'
      });
      return;
    }

    setLoading(true);
    try {
      await API.post(`/contacts/${replyModal.contact.id}/reply`, {
        message: replyModal.message
      });
      
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Reply Sent!',
        message: `Your reply has been sent to ${replyModal.contact.email}`
      });
      
      setReplyModal({ isOpen: false, contact: null, message: '' });
      fetchContacts();
    } catch (error) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Failed to Send',
        message: error.response?.data?.message || 'Failed to send reply. Please check your email configuration.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Message',
      message: 'Are you sure you want to delete this message? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await API.delete(`/contacts/${id}`);
          setModal({
            isOpen: true,
            type: 'success',
            title: 'Deleted!',
            message: 'Message deleted successfully.'
          });
          fetchContacts();
        } catch (error) {
          setModal({
            isOpen: true,
            type: 'error',
            title: 'Error',
            message: 'Failed to delete message. Please try again.'
          });
        }
      }
    });
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>Contact Messages</h1>
        <p>View and respond to messages from your portfolio visitors</p>
      </div>
      <div className="contacts-list">
        {contacts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <p>No messages yet.</p>
          </div>
        ) : (
          contacts.map(c => (
            <div key={c.id} className="contact-item">
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
                  <h3>{c.name}</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {new Date(c.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p style={{ color: 'var(--accent)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                  {c.email}
                </p>
                {c.subject && (
                  <p style={{ fontWeight: '600', marginBottom: '0.5rem' }}>
                    Subject: {c.subject}
                  </p>
                )}
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                  {c.message}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '1rem' }}>
                <button 
                  onClick={() => handleReply(c)}
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--bg-primary)',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                  </svg>
                  Reply
                </button>
                <button 
                  onClick={() => handleDelete(c.id)}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#ff4444',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #ff4444',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reply Modal */}
      {replyModal.isOpen && (
        <div className="modal-overlay" onClick={() => setReplyModal({ isOpen: false, contact: null, message: '' })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <h2>Reply to {replyModal.contact?.name}</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              To: {replyModal.contact?.email}
            </p>
            <textarea
              value={replyModal.message}
              onChange={(e) => setReplyModal({ ...replyModal, message: e.target.value })}
              placeholder="Write your reply..."
              rows="10"
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '8px',
                border: '2px solid var(--border)',
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                fontSize: '1rem',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button 
                onClick={sendReply}
                disabled={loading}
                className="btn-primary"
                style={{ flex: 1 }}
              >
                {loading ? 'Sending...' : 'Send Reply'}
              </button>
              <button 
                onClick={() => setReplyModal({ isOpen: false, contact: null, message: '' })}
                className="btn-secondary"
                style={{ flex: 1 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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

const AdminSettings = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  useEffect(() => {
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchUserData = async () => {
    try {
      const { data } = await API.get('/auth/profile');
      setFormData({
        ...formData,
        username: data.data.username,
        email: data.data.email
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Password Mismatch',
        message: 'New passwords do not match. Please try again.'
      });
      setLoading(false);
      return;
    }

    try {
      await API.put('/auth/profile', {
        username: formData.username,
        email: formData.email,
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });

      setModal({
        isOpen: true,
        type: 'success',
        title: 'Success!',
        message: 'Your account settings have been updated successfully.'
      });
      
      setFormData({ ...formData, currentPassword: '', newPassword: '', confirmPassword: '' });
      
      const user = JSON.parse(localStorage.getItem('user'));
      user.username = formData.username;
      user.email = formData.email;
      localStorage.setItem('user', JSON.stringify(user));
    } catch (error) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Update Failed',
        message: error.response?.data?.message || 'Failed to update settings. Please check your current password and try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-settings">
      <div className="dashboard-header">
        <h1>Account Settings</h1>
        <p>Manage your account information and security</p>
      </div>
      <form onSubmit={handleSubmit} className="settings-form">
        <div className="form-section">
          <h2>Account Information</h2>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-section">
          <h2>Change Password</h2>
          <p className="form-hint">Leave blank if you don't want to change your password</p>
          <div className="form-group">
            <label>Current Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPasswords.current ? 'text' : 'password'}
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleChange}
                placeholder="Enter current password"
                style={{ paddingRight: '3rem' }}
              />
              <button type="button" onClick={() => setShowPasswords(p => ({ ...p, current: !p.current }))}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                {showPasswords.current ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPasswords.new ? 'text' : 'password'}
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                placeholder="Enter new password"
                style={{ paddingRight: '3rem' }}
              />
              <button type="button" onClick={() => setShowPasswords(p => ({ ...p, new: !p.new }))}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                {showPasswords.new ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>Confirm New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPasswords.confirm ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm new password"
                style={{ paddingRight: '3rem' }}
              />
              <button type="button" onClick={() => setShowPasswords(p => ({ ...p, confirm: !p.confirm }))}
                style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
                {showPasswords.confirm ? '🙈' : '👁️'}
              </button>
            </div>
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Saving...' : 'Save Changes'}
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
  );
};

const SkillsManager = () => {
  const [skills, setSkills] = useState([]);
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '', onConfirm: null });
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [formData, setFormData] = useState({
    category: '',
    category_icon: '',
    skill_name: '',
    display_order: 0
  });
  const [loading, setLoading] = useState(false);

  // Predefined categories with icons
  const predefinedCategories = [
    { name: 'Frontend', icon: '💻' },
    { name: 'Backend', icon: '⚙️' },
    { name: 'Database', icon: '🗄️' },
    { name: 'DevOps', icon: '🚀' },
    { name: 'Mobile', icon: '📱' },
    { name: 'Tools', icon: '🛠️' },
    { name: 'Design', icon: '🎨' },
    { name: 'Testing', icon: '🧪' },
    { name: 'Cloud', icon: '☁️' },
    { name: 'Security', icon: '🔒' }
  ];

  useEffect(() => {
    fetchSkills();
  }, []);

  const fetchSkills = async () => {
    try {
      const { data } = await API.get('/skills/all');
      setSkills(data.data);
    } catch (error) {
      console.error('Error fetching skills:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Auto-fill icon when category is selected
    if (name === 'category') {
      const category = predefinedCategories.find(c => c.name === value);
      if (category) {
        setFormData(prev => ({ ...prev, category_icon: category.icon }));
      }
    }
  };

  const startEdit = (skill) => {
    setEditingSkill(skill.id);
    setFormData({
      category: skill.category,
      category_icon: skill.category_icon,
      skill_name: skill.skill_name,
      display_order: skill.display_order || 0
    });
    setShowAddForm(false);
  };

  const cancelEdit = () => {
    setEditingSkill(null);
    setFormData({
      category: '',
      category_icon: '',
      skill_name: '',
      display_order: 0
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingSkill) {
        await API.put(`/skills/${editingSkill}`, formData);
        setModal({
          isOpen: true,
          type: 'success',
          title: 'Skill Updated!',
          message: 'The skill has been updated successfully.'
        });
        cancelEdit();
      } else {
        await API.post('/skills', formData);
        setModal({
          isOpen: true,
          type: 'success',
          title: 'Skill Added!',
          message: 'The skill has been added successfully.'
        });
        setShowAddForm(false);
      }
      
      setFormData({
        category: '',
        category_icon: '',
        skill_name: '',
        display_order: 0
      });
      fetchSkills();
    } catch (error) {
      setModal({
        isOpen: true,
        type: 'error',
        title: editingSkill ? 'Failed to Update' : 'Failed to Add',
        message: error.response?.data?.message || `Failed to ${editingSkill ? 'update' : 'add'} skill. Please try again.`
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteSkill = async (id) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Skill',
      message: 'Are you sure you want to delete this skill? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await API.delete(`/skills/${id}`);
          setModal({
            isOpen: true,
            type: 'success',
            title: 'Deleted!',
            message: 'Skill deleted successfully.'
          });
          fetchSkills();
        } catch (error) {
          setModal({
            isOpen: true,
            type: 'error',
            title: 'Error',
            message: 'Failed to delete skill. Please try again.'
          });
        }
      }
    });
  };

  // Group skills by category for display
  const skillsByCategory = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) {
      acc[skill.category] = [];
    }
    acc[skill.category].push(skill);
    return acc;
  }, {});

  return (
    <div>
      <div className="dashboard-header">
        <h1>Manage Skills</h1>
        <p>Add, edit, or remove skills from your portfolio</p>
      </div>

      {!editingSkill && (
        <div style={{ marginBottom: '2rem' }}>
          <button 
            className="btn-primary" 
            onClick={() => {
              setShowAddForm(!showAddForm);
              if (showAddForm) {
                setFormData({
                  category: '',
                  category_icon: '',
                  skill_name: '',
                  display_order: 0
                });
              }
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            {showAddForm ? 'Cancel' : 'Add New Skill'}
          </button>
        </div>
      )}

      {(showAddForm || editingSkill) && (
        <form onSubmit={handleSubmit} className="form" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--accent)' }}>
            {editingSkill ? 'Edit Skill' : 'Add New Skill'}
          </h3>
          
          <div className="form-group">
            <label>Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: '1rem'
              }}
            >
              <option value="">Select a category</option>
              {predefinedCategories.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            name="category_icon"
            placeholder="Category Icon (e.g., 💻)"
            value={formData.category_icon}
            onChange={handleChange}
            required
          />
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '-0.5rem', marginBottom: '1rem' }}>
            Emoji icons work best. Auto-filled when category is selected.
          </p>

          <input
            type="text"
            name="skill_name"
            placeholder="Skill Name * (e.g., React.js, Node.js)"
            value={formData.skill_name}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            name="display_order"
            placeholder="Display Order (0-100)"
            value={formData.display_order}
            onChange={handleChange}
            min="0"
          />
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '-0.5rem', marginBottom: '1rem' }}>
            Lower numbers appear first within the category
          </p>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 1 }}>
              {loading ? (editingSkill ? 'Updating...' : 'Adding...') : (editingSkill ? 'Update Skill' : 'Add Skill')}
            </button>
            {editingSkill && (
              <button type="button" onClick={cancelEdit} className="btn-secondary" style={{ flex: 1 }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div className="skills-by-category">
        {Object.keys(skillsByCategory).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <p>No skills yet. Click "Add New Skill" to get started!</p>
          </div>
        ) : (
          Object.entries(skillsByCategory).map(([category, categorySkills]) => (
            <div key={category} style={{ marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--accent)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.5rem' }}>{categorySkills[0].category_icon}</span>
                {category}
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'normal' }}>
                  ({categorySkills.length} skills)
                </span>
              </h3>
              <div className="skills-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                {categorySkills
                  .sort((a, b) => a.display_order - b.display_order)
                  .map(skill => (
                    <div 
                      key={skill.id} 
                      className="skill-card"
                      style={{
                        padding: '1rem',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{skill.skill_name}</p>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                          Order: {skill.display_order}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button 
                          onClick={() => startEdit(skill)}
                          style={{
                            backgroundColor: 'transparent',
                            color: 'var(--accent)',
                            padding: '0.5rem',
                            borderRadius: '6px',
                            border: '1px solid var(--accent)',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                          }}
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => deleteSkill(skill.id)}
                          style={{
                            backgroundColor: '#ff4444',
                            color: 'white',
                            padding: '0.5rem',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                          }}
                          title="Delete"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))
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

export default Dashboard;
