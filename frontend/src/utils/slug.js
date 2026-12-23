/**
 * Builds a clean shareable route for a project case study.
 */
export function getProjectSlug(project) {
  if (!project) return '';
  if (project.slug) return project.slug;
  return String(project.id || '');
}

export function getProjectPath(project) {
  const slug = getProjectSlug(project);
  return slug ? `/projects/${encodeURIComponent(slug)}` : '/projects';
}

export function parseListField(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
  const str = String(val).trim();
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x).trim()).filter(Boolean);
    } catch (_) {}
  }
  return str
    .split(/\r?\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function availabilityMeta(status = 'open_opportunities') {
  switch (status) {
    case 'available_freelance':
      return { label: 'Available for Freelance', tone: 'green' };
    case 'unavailable':
      return { label: 'Currently Unavailable', tone: 'muted' };
    case 'open_opportunities':
    default:
      return { label: 'Open to Opportunities', tone: 'cyan' };
  }
}
