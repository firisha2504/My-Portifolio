import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { TechIcon } from '../utils/techIcons';
import { getProjectPath } from '../utils/slug';
import { trackEvent } from '../utils/analytics';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useInView } from '../utils/useInView';
import GitHubContributionCalendar from './GitHubContributionCalendar';
import './GitHubShowcase.css';

const LANGUAGE_COLORS = {
  JavaScript: '#f7df1e',
  TypeScript: '#3178c6',
  HTML: '#e34f26',
  CSS: '#2965f1',
  Python: '#3776ab',
  Java: '#f89820',
  PHP: '#777bb4',
  SQL: '#00758f',
  Shell: '#4eaa25',
  C: '#a8b9cc',
  'C++': '#f34b7d',
  'C#': '#178600',
  Go: '#00add8',
  Rust: '#dea584',
  Dart: '#0175c2',
  Kotlin: '#7f52ff',
  Vue: '#41b883',
  SCSS: '#c6538c',
};

function formatUpdatedDate(dateStr) {
  if (!dateStr) return 'Unknown';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Updated today';
  if (diffDays === 1) return 'Updated yesterday';
  if (diffDays < 30) return `Updated ${diffDays}d ago`;
  if (diffDays < 365) return `Updated ${Math.floor(diffDays / 30)}mo ago`;
  return `Updated ${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
}

function isValidDemoUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const GitHubMark = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
);

const StarIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const ForkIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <circle cx="18" cy="6" r="3" />
    <path d="M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9" />
    <path d="M12 12v3" />
  </svg>
);

const ExternalIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
  </svg>
);

const RepoCard = ({ repo, featured = false, index = 0 }) => {
  const prefersReduced = useReducedMotion();
  const [viewRef, inView] = useInView({ threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
  const langColor = repo.language ? LANGUAGE_COLORS[repo.language] || '#38bdf8' : '#64748b';
  const hasDemo = isValidDemoUrl(repo.homepage);
  const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [];
  const delayMs = prefersReduced ? 0 : Math.min(index * 45, 240);

  return (
    <div
      ref={viewRef}
      className={`gh-card-shell ${inView || prefersReduced ? 'is-revealed' : ''}`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      <article className={`gh-card ${featured ? 'gh-card-featured' : ''}`}>
        {repo.cover_image_url && (
          <div className="gh-card-cover">
            <img
              src={repo.cover_image_url}
              alt={`${repo.name} cover`}
              loading="lazy"
              decoding="async"
            />
            <div className="gh-card-cover-scrim" aria-hidden="true" />
          </div>
        )}

        <div className="gh-card-body">
          <div className="gh-card-top">
            <div className="gh-repo-title-wrap">
              <span className="gh-repo-icon" aria-hidden="true">
                <GitHubMark size={15} />
              </span>
              <h3 className="gh-repo-name">
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('github_click', repo.name, repo.full_name)}
                >
                  {repo.name}
                </a>
              </h3>
            </div>

            <div className="gh-card-badges">
              {featured && <span className="gh-pill gh-pill-featured">Featured</span>}
              {repo.linked_project && (
                <Link
                  to={getProjectPath(repo.linked_project)}
                  className="gh-pill gh-pill-linked"
                  title={`Open case study: ${repo.linked_project.title}`}
                >
                  Case Study
                </Link>
              )}
              {repo.archived && <span className="gh-pill gh-pill-muted">Archived</span>}
              {repo.fork && <span className="gh-pill gh-pill-muted">Fork</span>}
            </div>
          </div>

          <p className="gh-repo-desc">
            {repo.description || 'Public repository maintained on GitHub.'}
          </p>

          {topics.length > 0 && (
            <div className="gh-topics" aria-label="Repository topics">
              {topics.map((topic) => (
                <span key={topic} className="gh-topic-chip">
                  {topic}
                </span>
              ))}
            </div>
          )}

          <div className="gh-repo-meta">
            {repo.language ? (
              <span className="gh-meta-lang">
                <span className="gh-lang-dot" style={{ backgroundColor: langColor }} aria-hidden="true" />
                <TechIcon name={repo.language} size={13} />
                <span>{repo.language}</span>
              </span>
            ) : (
              <span className="gh-meta-lang gh-meta-muted">Code</span>
            )}

            <div className="gh-meta-stats">
              <span title={`${repo.stargazers_count} stars`}>
                <StarIcon />
                {repo.stargazers_count}
              </span>
              <span title={`${repo.forks_count} forks`}>
                <ForkIcon />
                {repo.forks_count}
              </span>
            </div>

            <span className="gh-meta-updated" title={repo.pushed_at || repo.updated_at || ''}>
              {formatUpdatedDate(repo.pushed_at || repo.updated_at)}
            </span>
          </div>

          <div className="gh-card-actions">
            <a
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="gh-btn gh-btn-secondary"
              onClick={() => trackEvent('github_click', repo.name, repo.full_name)}
            >
              <GitHubMark size={13} />
              <span>View Repository</span>
            </a>

            {hasDemo && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="gh-btn gh-btn-primary"
                onClick={() => trackEvent('live_demo_click', repo.name, repo.full_name)}
              >
                <ExternalIcon />
                <span>Live Demo</span>
              </a>
            )}
          </div>
        </div>
      </article>
    </div>
  );
};

const GitHubShowcase = ({ id = 'github', limit = null, compact = false, showViewAllPageLink = false }) => {
  const [repos, setRepos] = useState([]);
  const [profile, setProfile] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [settings, setSettings] = useState(null);
  const [meta, setMeta] = useState({});
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [sortBy, setSortBy] = useState('updated');

  const fetchRepos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort: 'updated' };
      if (limit) params.limit = limit;
      const { data } = await API.get('/github/repos', { params });
      if (!data.success) {
        setError(data.message || 'Unable to load GitHub repositories.');
        return;
      }
      setEnabled(data.enabled !== false);
      setRepos(Array.isArray(data.data) ? data.data : []);
      setProfile(data.profile || null);
      setLanguages(Array.isArray(data.languages) ? data.languages : []);
      setSettings(data.settings || null);
      setMeta(data.meta || {});
    } catch (err) {
      const status = err.response?.status;
      if (status === 429) {
        setError('GitHub API rate limit reached temporarily. Please check back in a few minutes.');
      } else {
        setError(err.response?.data?.message || 'Unable to connect to GitHub right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchRepos();
  }, [fetchRepos]);

  const processedRepos = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = repos.filter((repo) => {
      if (selectedLanguage && String(repo.language || '').toLowerCase() !== selectedLanguage.toLowerCase()) {
        return false;
      }
      if (query) {
        const hay = [
          repo.name,
          repo.description,
          repo.language,
          ...(Array.isArray(repo.topics) ? repo.topics : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      const aOrder = a.display_order > 0 ? a.display_order : Number.MAX_SAFE_INTEGER;
      const bOrder = b.display_order > 0 ? b.display_order : Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;

      if (sortBy === 'stars') return b.stargazers_count - a.stargazers_count;
      if (sortBy === 'forks') return b.forks_count - a.forks_count;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return new Date(b.pushed_at || b.updated_at || 0) - new Date(a.pushed_at || a.updated_at || 0);
    });
  }, [repos, search, selectedLanguage, sortBy]);

  const isFiltering = Boolean(search.trim() || selectedLanguage);
  const featuredRepos = useMemo(
    () => (isFiltering ? [] : processedRepos.filter((r) => r.is_featured)),
    [processedRepos, isFiltering]
  );
  const standardRepos = useMemo(
    () => (isFiltering ? processedRepos : processedRepos.filter((r) => !r.is_featured)),
    [processedRepos, isFiltering]
  );

  // Respect Admin Dashboard disable switch
  if (!loading && !enabled) {
    return null;
  }

  const username = settings?.username || profile?.login || 'firisha2504';
  const profileUrl = profile?.html_url || `https://github.com/${username}`;

  return (
    <section id={id} className={`gh-section ${compact ? 'gh-section-compact' : ''}`} aria-labelledby="gh-heading">
      <div className="gh-container">
        <div className="gh-header-row">
          <div className="gh-header">
            <span className="section-badge gh-badge">
              <GitHubMark size={12} />
              <span>GitHub</span>
            </span>
            <h2 id="gh-heading">Code &amp; Activity</h2>
            <p>
              {compact
                ? 'Live contribution activity and recently updated public repositories.'
                : 'Live public repositories synced from GitHub — complementing my curated case studies with active code, experiments, and tools.'}
            </p>
          </div>
          {compact && (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gh-header-link"
              onClick={() => trackEvent('github_click', username, 'GitHub Profile')}
            >
              <span>@{username} ↗</span>
            </a>
          )}
        </div>

        {/* Profile Stats Strip (full view only to avoid repeating stats on Home) */}
        {!compact && profile && (
          <div className="gh-profile-strip">
            <div className="gh-profile-identity">
              {profile.avatar_url && (
                <img
                  src={profile.avatar_url}
                  alt={`${profile.login} GitHub avatar`}
                  className="gh-profile-avatar"
                  loading="lazy"
                />
              )}
              <div>
                <strong>{profile.name || profile.login}</strong>
                <span>@{profile.login}</span>
              </div>
            </div>

            <div className="gh-profile-stats" aria-label="GitHub profile statistics">
              <div className="gh-stat-item">
                <strong>{profile.public_repos}</strong>
                <span>Public Repos</span>
              </div>
              <div className="gh-stat-item">
                <strong>{profile.followers}</strong>
                <span>Followers</span>
              </div>
              <div className="gh-stat-item">
                <strong>{profile.following}</strong>
                <span>Following</span>
              </div>
            </div>

            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gh-btn gh-btn-secondary gh-profile-link"
              onClick={() => trackEvent('github_click', profile.login, 'GitHub Profile')}
            >
              <GitHubMark size={14} />
              <span>Follow on GitHub</span>
            </a>
          </div>
        )}

        {/* Real-time 12-month GitHub Activity Contribution Calendar */}
        <GitHubContributionCalendar username={username} />

        {meta.warning && (
          <div className="gh-notice" role="status">
            <span>{meta.warning}</span>
          </div>
        )}

        {/* Toolbar: Search, Language Filter & Sort (full view only) */}
        {!compact && !loading && !error && repos.length > 0 && (
          <div className="gh-toolbar">
            <div className="gh-search-wrap">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search repositories, language, or topic..."
                aria-label="Search GitHub repositories"
              />
            </div>

            <div className="gh-sort-wrap">
              <label htmlFor={`${id}-sort`}>Sort</label>
              <select
                id={`${id}-sort`}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="updated">Recently Updated</option>
                <option value="stars">Most Stars</option>
                <option value="forks">Most Forks</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>
          </div>
        )}

        {!compact && !loading && !error && languages.length > 0 && (
          <div className="gh-lang-filters" role="group" aria-label="Filter repositories by language">
            <button
              type="button"
              className={`gh-lang-chip ${selectedLanguage === '' ? 'is-active' : ''}`}
              onClick={() => setSelectedLanguage('')}
            >
              All ({repos.length})
            </button>
            {languages.map((lang) => {
              const count = repos.filter((r) => r.language === lang).length;
              if (count === 0) return null;
              return (
                <button
                  key={lang}
                  type="button"
                  className={`gh-lang-chip ${selectedLanguage === lang ? 'is-active' : ''}`}
                  onClick={() => setSelectedLanguage(selectedLanguage === lang ? '' : lang)}
                >
                  <span
                    className="gh-lang-dot"
                    style={{ backgroundColor: LANGUAGE_COLORS[lang] || '#38bdf8' }}
                    aria-hidden="true"
                  />
                  <span>{lang}</span>
                  <small>{count}</small>
                </button>
              );
            })}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="gh-grid" aria-label="Loading GitHub repositories">
            {(compact ? [0, 1, 2] : [0, 1, 2, 3, 4, 5]).map((i) => (
              <div key={i} className="gh-skeleton-card" aria-hidden="true">
                <div className="gh-skel-line gh-skel-title" />
                <div className="gh-skel-line" />
                <div className="gh-skel-line gh-skel-short" />
                <div className="gh-skel-footer" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="gh-state-card gh-state-error" role="alert">
            <p>{error}</p>
            <div className="gh-state-actions">
              <button type="button" className="gh-btn gh-btn-primary" onClick={fetchRepos}>
                Retry Sync
              </button>
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gh-btn gh-btn-secondary"
              >
                Open GitHub Profile
              </a>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && processedRepos.length === 0 && (
          <div className="gh-state-card">
            <p>
              {isFiltering
                ? 'No repositories match your current search or language filter.'
                : 'No public repositories are currently available to display.'}
            </p>
            {isFiltering && (
              <button
                type="button"
                className="gh-btn gh-btn-secondary"
                onClick={() => {
                  setSearch('');
                  setSelectedLanguage('');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        )}

        {/* Featured Repositories Row */}
        {!loading && !error && featuredRepos.length > 0 && (
          <div className="gh-featured-group">
            <div className="gh-subhead">
              <span className="gh-subhead-dot" aria-hidden="true" />
              <h3>Featured Repositories</h3>
            </div>
            <div className={`gh-grid ${featuredRepos.length === 1 ? 'gh-grid-single' : featuredRepos.length === 2 ? 'gh-grid-two' : ''}`}>
              {featuredRepos.map((repo, idx) => (
                <RepoCard key={repo.id || repo.name} repo={repo} featured index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Standard Repository Grid */}
        {!loading && !error && standardRepos.length > 0 && (
          <div className="gh-grid">
            {standardRepos.map((repo, idx) => (
              <RepoCard key={repo.id || repo.name} repo={repo} index={idx} />
            ))}
          </div>
        )}

        {/* Bottom Actions */}
        {!loading && !error && !compact && (
          <div className="gh-footer-cta">
            <a
              href={`${profileUrl}?tab=repositories`}
              target="_blank"
              rel="noopener noreferrer"
              className="gh-btn gh-btn-secondary gh-btn-lg"
              onClick={() => trackEvent('github_click', username, 'View All Repositories')}
            >
              <GitHubMark size={15} />
              <span>View All Repositories on GitHub →</span>
            </a>
            {showViewAllPageLink && (
              <Link to="/projects#github" className="gh-btn gh-btn-outline gh-btn-lg">
                Browse Full Code Gallery
              </Link>
            )}
          </div>
        )}
        {!loading && !error && compact && (
          <div className="gh-compact-footer">
            <a
              href={`${profileUrl}?tab=repositories`}
              target="_blank"
              rel="noopener noreferrer"
              className="gh-compact-link"
              onClick={() => trackEvent('github_click', username, 'View All Repositories')}
            >
              View all repositories on GitHub ↗
            </a>
            {showViewAllPageLink && (
              <Link to="/projects#github" className="gh-compact-link">
                Browse code gallery →
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default GitHubShowcase;
