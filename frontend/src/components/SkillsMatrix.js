import React, { useMemo } from 'react';
import { TechIcon, getTechMeta, matchesTechFilter } from '../utils/techIcons';
import './PortfolioSections.css';

const GROUP_ORDER = ['Frontend', 'Backend', 'Database', 'Tools', 'Graphic Design'];

function mapCategory(rawCategory = '', techName = '') {
  const c = String(rawCategory).toLowerCase();
  const n = String(techName).toLowerCase();
  if (/design|photoshop|illustrator|figma|branding|ui/.test(c) || /photoshop|illustrator|figma/.test(n)) {
    return 'Graphic Design';
  }
  if (/front|mobile|react|html|css|next|tailwind/.test(c)) return 'Frontend';
  if (/back|api|node|express|python/.test(c)) return 'Backend';
  if (/data|sql|mongo|redis|postgres/.test(c)) return 'Database';
  return 'Tools';
}

const SkillsMatrix = ({ skills = [], projects = [], onSelectTech }) => {
  const grouped = useMemo(() => {
    const buckets = {
      Frontend: new Map(),
      Backend: new Map(),
      Database: new Map(),
      Tools: new Map(),
      'Graphic Design': new Map(),
    };

    const add = (name, rawCat) => {
      const clean = String(name || '').trim();
      if (!clean) return;
      const meta = getTechMeta(clean);
      const group = mapCategory(rawCat || meta.category, clean);
      if (!buckets[group].has(meta.id)) {
        buckets[group].set(meta.id, {
          id: meta.id,
          name: clean,
          projectCount: projects.filter((p) => matchesTechFilter(p, clean)).length,
        });
      }
    };

    skills.forEach((s) => add(s.name, s.category));
    projects.forEach((p) => {
      (p.tech_stack || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => add(t, ''));
    });

    return GROUP_ORDER.map((group) => ({
      group,
      items: Array.from(buckets[group].values()),
    })).filter((g) => g.items.length > 0);
  }, [skills, projects]);

  if (grouped.length === 0) return null;

  return (
    <div id="skills" className="ps-skills-matrix">
      {grouped.map(({ group, items }) => (
        <div key={group} className="ps-skill-group">
          <h3>{group}</h3>
          <div className="ps-skill-items">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="ps-skill-tile"
                onClick={() => onSelectTech && onSelectTech(item.name)}
                title={
                  item.projectCount > 0
                    ? `Show ${item.projectCount} project${item.projectCount > 1 ? 's' : ''} using ${item.name}`
                    : item.name
                }
              >
                <TechIcon name={item.name} size={18} />
                <span className="ps-skill-name">{item.name}</span>
                {item.projectCount > 0 && (
                  <span className="ps-skill-count">{item.projectCount}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkillsMatrix;
