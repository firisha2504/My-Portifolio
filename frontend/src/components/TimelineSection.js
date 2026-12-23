import React, { useState, useMemo } from 'react';
import './PortfolioSections.css';

const TYPE_META = {
  experience: { label: 'Experience', icon: '💼' },
  freelance: { label: 'Freelance', icon: '🚀' },
  education: { label: 'Education', icon: '🎓' },
  certification: { label: 'Certification', icon: '📜' },
  achievement: { label: 'Achievement', icon: '🏆' },
};

const TimelineSection = ({ items = [] }) => {
  const [filter, setFilter] = useState('all');

  const types = useMemo(() => {
    const present = new Set(items.map((i) => i.type));
    return ['all', ...Object.keys(TYPE_META).filter((t) => present.has(t))];
  }, [items]);

  const visible = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.type === filter);
  }, [items, filter]);

  // Only render real verified entries from the database
  if (!items || items.length === 0) return null;

  return (
    <section id="timeline" className="ps-section">
      <div className="pg-container">
        <div className="pg-header">
          <span className="section-badge">Background</span>
          <h2>Experience &amp; Education</h2>
          <p>Verified milestones across software engineering, design, freelance work, and education.</p>
        </div>

        {types.length > 2 && (
          <div className="ps-tabs" role="tablist">
            {types.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={filter === t}
                className={`ps-tab ${filter === t ? 'is-active' : ''}`}
                onClick={() => setFilter(t)}
              >
                {t === 'all' ? 'All' : TYPE_META[t]?.label || t}
              </button>
            ))}
          </div>
        )}

        <ol className="ps-timeline">
          {visible.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.experience;
            return (
              <li key={item.id} className="ps-tl-item">
                <span className="ps-tl-node" aria-hidden="true">{meta.icon}</span>
                <div className="ps-tl-card">
                  <div className="ps-tl-top">
                    <span className="ps-tl-type">{meta.label}</span>
                    {item.period && <span className="ps-tl-period">{item.period}</span>}
                  </div>
                  <h3>{item.title}</h3>
                  {item.organization && <div className="ps-tl-org">{item.organization}</div>}
                  {item.description && <p>{item.description}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

export default TimelineSection;
