import React, { useState, useEffect, useMemo, useCallback } from 'react';
import API from '../utils/api';
import { trackEvent } from '../utils/analytics';
import './GitHubContributionCalendar.css';

const REFRESH_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function parseUtcDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatTooltipDate(dateStr) {
  const date = parseUtcDate(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function buildCalendarWeeks(contributions = []) {
  if (!Array.isArray(contributions) || contributions.length === 0) {
    return { weeks: [], monthLabels: [] };
  }

  const sorted = [...contributions].sort((a, b) => a.date.localeCompare(b.date));
  const weeks = [];
  let currentWeek = new Array(7).fill(null);

  sorted.forEach((day, idx) => {
    const weekday = parseUtcDate(day.date).getUTCDay(); // 0 = Sun .. 6 = Sat
    if (idx > 0 && weekday === 0) {
      weeks.push(currentWeek);
      currentWeek = new Array(7).fill(null);
    }
    currentWeek[weekday] = day;
  });
  weeks.push(currentWeek);

  // Align month abbreviations cleanly above each new month's first week column
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelCol = -10;

  weeks.forEach((week, colIdx) => {
    const firstValid = week.find(Boolean);
    if (!firstValid) return;
    const month = parseUtcDate(firstValid.date).getUTCMonth();
    if (month !== lastMonth) {
      if (colIdx - lastLabelCol >= 2) {
        monthLabels.push({ colIdx, label: MONTH_NAMES[month] });
        lastLabelCol = colIdx;
      }
      lastMonth = month;
    }
  });

  return { weeks, monthLabels };
}

const GitHubMark = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
  </svg>
);

const GitHubContributionCalendar = ({ username = 'firisha2504' }) => {
  const [calendarData, setCalendarData] = useState(null);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDay, setActiveDay] = useState(null);

  const loadContributions = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const { data } = await API.get('/github/contributions');
      if (!data.success) {
        if (!silent) setError(data.message || 'Unable to load GitHub contributions.');
        return;
      }
      if (data.enabled === false) {
        setCalendarData(null);
        return;
      }
      setCalendarData(data.data || null);
      setMeta(data.meta || {});
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.response?.data?.message || 'Unable to fetch GitHub contribution activity right now.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContributions();
    const timer = setInterval(() => {
      if (!document.hidden) loadContributions({ silent: true });
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadContributions]);

  const { weeks, monthLabels } = useMemo(
    () => buildCalendarWeeks(calendarData?.contributions || []),
    [calendarData]
  );

  const activeUser = calendarData?.username || username;
  const profileUrl = `https://github.com/${activeUser}`;

  return (
    <div className="ghc-card" aria-labelledby="ghc-title">
      <div className="ghc-head">
        <div>
          <span className="ghc-eyebrow">GitHub Activity</span>
          <h3 id="ghc-title">
            {loading
              ? 'Loading contribution history...'
              : calendarData
                ? `${calendarData.total.toLocaleString()} ${calendarData.total === 1 ? 'contribution' : 'contributions'} in the last year`
                : 'Contribution Activity'}
          </h3>
          {meta.fetched_at && !loading && (
            <p className="ghc-meta-line">
              Live data for @{activeUser} · Refreshes automatically every 15 min
            </p>
          )}
        </div>

        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ghc-profile-btn"
          onClick={() => trackEvent('github_click', activeUser, 'GitHub Activity Profile')}
        >
          <GitHubMark size={14} />
          <span>View GitHub Profile</span>
        </a>
      </div>

      {meta.warning && (
        <div className="ghc-warning" role="status">
          {meta.warning}
        </div>
      )}

      {loading && (
        <div className="ghc-skeleton" aria-label="Loading contribution heatmap">
          <div className="ghc-skel-grid" />
        </div>
      )}

      {!loading && error && (
        <div className="ghc-error" role="alert">
          <p>{error}</p>
          <button type="button" className="ghc-retry-btn" onClick={() => loadContributions()}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && weeks.length > 0 && (
        <>
          <div className="ghc-scroll" role="region" aria-label="12-month GitHub contribution calendar">
            <div className="ghc-calendar">
              {/* Weekday column */}
              <div className="ghc-weekdays" aria-hidden="true">
                <span className="ghc-month-spacer" />
                {DAY_LABELS.map((label, idx) => (
                  <span key={idx} className="ghc-weekday">
                    {label}
                  </span>
                ))}
              </div>

              {/* Month labels + 52/53 week columns */}
              <div className="ghc-grid-area">
                <div
                  className="ghc-months"
                  style={{ gridTemplateColumns: `repeat(${weeks.length}, var(--ghc-cell))` }}
                  aria-hidden="true"
                >
                  {monthLabels.map((m) => (
                    <span
                      key={`${m.label}-${m.colIdx}`}
                      className="ghc-month-label"
                      style={{ gridColumn: `${m.colIdx + 1} / span 3` }}
                    >
                      {m.label}
                    </span>
                  ))}
                </div>

                <div className="ghc-weeks" role="grid" aria-label="Daily contribution counts">
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="ghc-week-col" role="row">
                      {week.map((day, dIdx) => {
                        if (!day) {
                          return <span key={dIdx} className="ghc-cell is-empty" aria-hidden="true" />;
                        }
                        const countText = day.count === 0
                          ? 'No contributions'
                          : `${day.count} ${day.count === 1 ? 'contribution' : 'contributions'}`;
                        const label = `${countText} on ${formatTooltipDate(day.date)}`;

                        return (
                          <button
                            key={day.date}
                            type="button"
                            className={`ghc-cell level-${day.level} ${activeDay?.date === day.date ? 'is-active' : ''}`}
                            aria-label={label}
                            title={label}
                            onMouseEnter={() => setActiveDay({ ...day, label })}
                            onFocus={() => setActiveDay({ ...day, label })}
                            onMouseLeave={() => setActiveDay(null)}
                            onBlur={() => setActiveDay(null)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="ghc-footer">
            <div className="ghc-tooltip-bar" role="status" aria-live="polite">
              {activeDay ? (
                <span>
                  <strong>
                    {activeDay.count === 0
                      ? 'No contributions'
                      : `${activeDay.count} ${activeDay.count === 1 ? 'contribution' : 'contributions'}`}
                  </strong>{' '}
                  on {formatTooltipDate(activeDay.date)}
                </span>
              ) : (
                <span className="ghc-hint">Hover or focus any square to inspect daily activity</span>
              )}
            </div>

            <div className="ghc-legend" aria-label="Contribution intensity legend">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span key={lvl} className={`ghc-cell level-${lvl}`} aria-hidden="true" />
              ))}
              <span>More</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GitHubContributionCalendar;
