import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import Modal from './Modal';
import { getProjectPath } from '../utils/slug';
import './GitHubAdminManager.css';

const GitHubRepoRow = ({ repo, onSave, onReset }) => {
  const [featured, setFeatured] = useState(Boolean(repo.is_featured));
  const [hidden, setHidden] = useState(Boolean(repo.is_hidden));
  const [customDesc, setCustomDesc] = useState(repo.custom_description || '');
  const [coverUrl, setCoverUrl] = useState(repo.cover_image_url || '');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(repo.cover_image_url || '');
  const [displayOrder, setDisplayOrder] = useState(Number(repo.display_order || 0));
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFeatured(Boolean(repo.is_featured));
    setHidden(Boolean(repo.is_hidden));
    setCustomDesc(repo.custom_description || '');
    setCoverUrl(repo.cover_image_url || '');
    setCoverPreview(repo.cover_image_url || '');
    setCoverFile(null);
    setDisplayOrder(Number(repo.display_order || 0));
  }, [repo]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Cover image must be smaller than 5MB.');
      return;
    }
    setCoverFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setCoverPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('repo_full_name', repo.full_name || '');
      formData.append('is_featured', String(featured));
      formData.append('is_hidden', String(hidden));
      formData.append('custom_description', customDesc);
      formData.append('display_order', String(Number(displayOrder) || 0));
      if (coverFile) {
        formData.append('cover_image', coverFile);
      } else {
        formData.append('cover_image_url', coverUrl.trim());
      }
      await onSave(repo.name, formData);
      setCoverFile(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`gha-repo-card ${hidden ? 'is-hidden' : ''} ${featured ? 'is-featured' : ''}`}>
      <div className="gha-repo-main">
        {coverPreview && (
          <img src={coverPreview} alt={`${repo.name} cover`} className="gha-repo-thumb" />
        )}
        <div className="gha-repo-info">
          <div className="gha-repo-heading">
            <a href={repo.html_url} target="_blank" rel="noopener noreferrer">
              {repo.name}
            </a>
            {repo.language && <span className="adm-badge adm-badge-cyan">{repo.language}</span>}
            {repo.fork && <span className="adm-badge adm-badge-muted">Fork</span>}
            {repo.archived && <span className="adm-badge adm-badge-muted">Archived</span>}
            {featured && <span className="adm-badge gha-badge-yellow">Featured</span>}
            {hidden && <span className="adm-badge adm-badge-muted">Hidden</span>}
            {repo.linked_project && (
              <Link to={getProjectPath(repo.linked_project)} className="adm-badge adm-badge-green">
                Linked: {repo.linked_project.title}
              </Link>
            )}
          </div>
          <p className="gha-repo-desc">
            {customDesc || repo.github_description || 'No description on GitHub.'}
          </p>
          <div className="gha-repo-stats">
            <span>★ {repo.stargazers_count}</span>
            <span>⑂ {repo.forks_count}</span>
            <span>Order: {displayOrder || 'auto'}</span>
            {repo.pushed_at && <span>Updated {new Date(repo.pushed_at).toLocaleDateString()}</span>}
          </div>
        </div>

        <div className="gha-repo-quick">
          <label className="gha-toggle-chip">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span>Featured</span>
          </label>
          <label className="gha-toggle-chip">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
            />
            <span>Hide</span>
          </label>
          <button
            type="button"
            className="gha-btn-ghost"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? 'Close' : 'Customize'}
          </button>
          <button
            type="button"
            className="btn-primary gha-btn-sm"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="gha-repo-editor">
          <div className="gha-editor-grid">
            <div className="gha-field">
              <label>Custom Portfolio Description</label>
              <textarea
                rows="3"
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder={repo.github_description || 'Leave blank to use the description from GitHub'}
              />
            </div>

            <div className="gha-field">
              <label>Display Order (1 = first, 0 = automatic)</label>
              <input
                type="number"
                min="0"
                max="999"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />

              <label style={{ marginTop: '0.75rem' }}>Cover Image URL or Upload</label>
              <div className="gha-cover-controls">
                <input
                  type="url"
                  value={coverUrl}
                  onChange={(e) => {
                    setCoverUrl(e.target.value);
                    setCoverFile(null);
                    setCoverPreview(e.target.value);
                  }}
                  placeholder="https://... (optional)"
                  disabled={Boolean(coverFile)}
                />
                <label className="gha-upload-btn">
                  Upload
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} hidden />
                </label>
                {(coverUrl || coverFile || coverPreview) && (
                  <button
                    type="button"
                    className="gha-btn-ghost gha-danger"
                    onClick={() => {
                      setCoverUrl('');
                      setCoverFile(null);
                      setCoverPreview('');
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="gha-editor-footer">
            {repo.has_override && (
              <button type="button" className="gha-btn-ghost gha-danger" onClick={() => onReset(repo.name)}>
                Reset to GitHub Default
              </button>
            )}
            <button type="button" className="btn-primary gha-btn-sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving Changes...' : 'Save Repository Settings'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const GitHubAdminManager = () => {
  const [settings, setSettings] = useState({
    username: 'firisha2504',
    enabled: true,
    auto_sync: true,
    include_forks: false,
    include_archived: false,
    max_repos: 12,
    last_synced_at: null,
  });
  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '' });

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/github/admin/overview');
      const payload = data?.data || {};
      if (payload.settings) setSettings(payload.settings);
      setProfile(payload.profile || null);
      setRepos(Array.isArray(payload.repos) ? payload.repos : []);
      setMeta(payload.meta || {});
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Load Failed',
        message: err.response?.data?.message || 'Unable to load GitHub integration overview.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const { data } = await API.put('/github/admin/settings', settings);
      if (data?.data) setSettings(data.data);
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Settings Saved',
        message: 'GitHub integration settings have been persisted.',
      });
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || 'Could not save GitHub settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const { data } = await API.post('/github/admin/sync');
      const payload = data?.data || {};
      if (payload.settings) setSettings(payload.settings);
      setProfile(payload.profile || null);
      setRepos(Array.isArray(payload.repos) ? payload.repos : []);
      setMeta(payload.meta || {});
      setModal({
        isOpen: true,
        type: payload.meta?.stale ? 'info' : 'success',
        title: payload.meta?.stale ? 'Using Cached Snapshot' : 'Sync Complete',
        message: data.message || 'Repositories refreshed from GitHub.',
      });
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Sync Failed',
        message: err.response?.data?.message || 'Unable to sync with GitHub right now.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveRepo = async (repoName, formData) => {
    try {
      await API.put(`/github/admin/repos/${encodeURIComponent(repoName)}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await loadOverview();
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Repository Updated',
        message: `Saved showcase settings for "${repoName}".`,
      });
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || `Failed to save settings for "${repoName}".`,
      });
    }
  };

  const handleResetRepo = async (repoName) => {
    try {
      await API.delete(`/github/admin/repos/${encodeURIComponent(repoName)}/override`);
      await loadOverview();
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Override Reset',
        message: `"${repoName}" now uses default GitHub metadata.`,
      });
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Reset Failed',
        message: err.response?.data?.message || 'Unable to reset repository overrides.',
      });
    }
  };

  const visibleRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repos.filter((r) => {
      if (filterMode === 'featured' && !r.is_featured) return false;
      if (filterMode === 'hidden' && !r.is_hidden) return false;
      if (filterMode === 'forks' && !r.fork) return false;
      if (filterMode === 'archived' && !r.archived) return false;
      if (q) {
        const hay = `${r.name} ${r.description} ${r.language || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [repos, search, filterMode]);

  return (
    <div className="gha-wrap">
      <div className="dashboard-header gha-header-row">
        <div>
          <h1>GitHub Integration</h1>
          <p>Sync public repositories, curate featured repos, hide items, and assign custom descriptions or covers.</p>
        </div>
        <button
          type="button"
          className="btn-primary gha-btn-sync"
          onClick={handleSyncNow}
          disabled={syncing}
        >
          {syncing ? 'Syncing...' : '↻ Sync Now'}
        </button>
      </div>

      {/* Summary & Sync Status */}
      <div className="adm-metrics-row">
        <div className="adm-metric-card">
          <span className="adm-metric-label">Status</span>
          <strong className="adm-metric-value" style={{ fontSize: '1.2rem' }}>
            {settings.enabled ? 'Enabled' : 'Disabled'}
          </strong>
          <small className="adm-metric-sub">@{settings.username}</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Synced Repos</span>
          <strong className="adm-metric-value">{repos.length}</strong>
          <small className="adm-metric-sub">
            {repos.filter((r) => r.is_featured).length} featured · {repos.filter((r) => r.is_hidden).length} hidden
          </small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">GitHub Followers</span>
          <strong className="adm-metric-value">{profile ? profile.followers : '—'}</strong>
          <small className="adm-metric-sub">{profile ? `${profile.following} following` : 'API offline'}</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Cache</span>
          <strong className="adm-metric-value" style={{ fontSize: '1.1rem' }}>
            {meta.stale ? 'Stale' : meta.cached ? 'Cached' : 'Live'}
          </strong>
          <small className="adm-metric-sub">
            {settings.last_synced_at
              ? new Date(settings.last_synced_at).toLocaleString()
              : 'Not synced yet'}
          </small>
        </div>
      </div>

      {meta.warning && (
        <div className="gha-warning" role="status">
          {meta.warning}
        </div>
      )}

      {/* Integration Settings Card */}
      <form className="adm-card gha-settings-card" onSubmit={handleSaveSettings}>
        <div className="adm-card-head">
          <h2>Integration Settings</h2>
          {meta.rate_limit?.remaining !== null && meta.rate_limit?.remaining !== undefined && (
            <small className="adm-muted">
              GitHub API quota: {meta.rate_limit.remaining}/{meta.rate_limit.limit} remaining
            </small>
          )}
        </div>

        <div className="gha-settings-grid">
          <div className="gha-field">
            <label htmlFor="gh-username">GitHub Username</label>
            <input
              id="gh-username"
              type="text"
              value={settings.username}
              onChange={(e) => setSettings({ ...settings, username: e.target.value })}
              required
            />
          </div>

          <div className="gha-field">
            <label htmlFor="gh-max">Max Repos on Public Showcase</label>
            <input
              id="gh-max"
              type="number"
              min="1"
              max="50"
              value={settings.max_repos}
              onChange={(e) => setSettings({ ...settings, max_repos: Number(e.target.value) || 12 })}
            />
          </div>
        </div>

        <div className="gha-switches">
          <label className="gha-switch">
            <input
              type="checkbox"
              checked={Boolean(settings.enabled)}
              onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
            />
            <span>Enable GitHub Integration on Public Site</span>
          </label>

          <label className="gha-switch">
            <input
              type="checkbox"
              checked={Boolean(settings.auto_sync)}
              onChange={(e) => setSettings({ ...settings, auto_sync: e.target.checked })}
            />
            <span>Automatic Sync (15-min cache)</span>
          </label>

          <label className="gha-switch">
            <input
              type="checkbox"
              checked={Boolean(settings.include_forks)}
              onChange={(e) => setSettings({ ...settings, include_forks: e.target.checked })}
            />
            <span>Show Forks by Default</span>
          </label>

          <label className="gha-switch">
            <input
              type="checkbox"
              checked={Boolean(settings.include_archived)}
              onChange={(e) => setSettings({ ...settings, include_archived: e.target.checked })}
            />
            <span>Show Archived by Default</span>
          </label>
        </div>

        <div className="gha-settings-actions">
          <button type="submit" className="btn-primary gha-btn-sm" disabled={savingSettings}>
            {savingSettings ? 'Saving...' : 'Save Integration Settings'}
          </button>
        </div>
      </form>

      {/* Repository Curation List */}
      <section className="adm-card" style={{ marginTop: '1.25rem' }}>
        <div className="adm-card-head">
          <h2>Repository Curation ({visibleRepos.length})</h2>
          <div className="gha-filter-row">
            <input
              type="text"
              placeholder="Filter repos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="gha-filter-input"
            />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="gha-filter-select"
            >
              <option value="all">All Repos</option>
              <option value="featured">Featured Only</option>
              <option value="hidden">Hidden Only</option>
              <option value="forks">Forks</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="adm-muted">Loading repositories from GitHub...</p>
        ) : visibleRepos.length === 0 ? (
          <p className="adm-muted">No repositories found matching the selected filter.</p>
        ) : (
          <div className="gha-repo-list">
            {visibleRepos.map((repo) => (
              <GitHubRepoRow
                key={repo.id || repo.name}
                repo={repo}
                onSave={handleSaveRepo}
                onReset={handleResetRepo}
              />
            ))}
          </div>
        )}
      </section>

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

export default GitHubAdminManager;
