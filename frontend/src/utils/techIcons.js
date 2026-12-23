import React from 'react';

/**
 * Crisp inline SVG logos and metadata for recognized technologies & creative tools.
 * Used across the Intro Canvas sprite cache, Project Orbit badges, Detail Modal, and Tech Universe.
 */
export const TECH_META = {
  html5: {
    name: 'HTML5',
    short: 'H5',
    color: '#e34f26',
    bg: 'rgba(227, 79, 38, 0.16)',
    category: 'Frontend',
    aliases: ['html', 'html5'],
    svg: '<path d="M4 3l1.4 16L12 21l6.6-2L20 3H4zm12.8 5.2H9l.2 2.4h7.4l-.6 6.1-4 1.1-4-1.1-.3-3h2.1l.1 1.4 2.1.6 2.1-.6.2-2.3H7.2L6.6 6h10.4l-.2 2.2z" fill="#e34f26"/>',
  },
  css3: {
    name: 'CSS3',
    short: 'C3',
    color: '#2965f1',
    bg: 'rgba(41, 101, 241, 0.16)',
    category: 'Frontend',
    aliases: ['css', 'css3', 'scss', 'sass'],
    svg: '<path d="M4 3l1.4 16L12 21l6.6-2L20 3H4zm12.6 5.1l-.2 2.2H9.6l.2 2h6.3l-.5 5.4-3.6 1-3.6-1-.2-2.6h2.1l.1 1 1.6.4 1.6-.4.2-1.8H7.8L7.2 6h10l-.6 2.1z" fill="#38bdf8"/>',
  },
  javascript: {
    name: 'JavaScript',
    short: 'JS',
    color: '#f7df1e',
    bg: 'rgba(247, 223, 30, 0.14)',
    category: 'Frontend',
    aliases: ['javascript', 'js', 'es6', 'vanilla js'],
    svg: '<rect x="3" y="3" width="18" height="18" rx="2.5" fill="#f7df1e"/><text x="12" y="16.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#111">JS</text>',
  },
  typescript: {
    name: 'TypeScript',
    short: 'TS',
    color: '#3178c6',
    bg: 'rgba(49, 120, 198, 0.18)',
    category: 'Frontend',
    aliases: ['typescript', 'ts'],
    svg: '<rect x="3" y="3" width="18" height="18" rx="2.5" fill="#3178c6"/><text x="12" y="16.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#fff">TS</text>',
  },
  react: {
    name: 'React',
    short: 'Re',
    color: '#61dafb',
    bg: 'rgba(97, 218, 251, 0.14)',
    category: 'Frontend',
    aliases: ['react', 'react.js', 'reactjs', 'react native'],
    svg: '<circle cx="12" cy="12" r="2.1" fill="#61dafb"/><ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="#61dafb" stroke-width="1.3" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(60 12 12)" stroke="#61dafb" stroke-width="1.3" fill="none"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(120 12 12)" stroke="#61dafb" stroke-width="1.3" fill="none"/>',
  },
  nextjs: {
    name: 'Next.js',
    short: 'Nx',
    color: '#e2e8f0',
    bg: 'rgba(226, 232, 240, 0.14)',
    category: 'Frontend',
    aliases: ['next', 'next.js', 'nextjs'],
    svg: '<circle cx="12" cy="12" r="9" fill="#0f172a" stroke="#e2e8f0" stroke-width="1.4"/><path d="M8.5 16V8l7.5 10M15.5 8v5" stroke="#e2e8f0" stroke-width="1.5" stroke-linecap="round"/>',
  },
  tailwind: {
    name: 'Tailwind CSS',
    short: 'TW',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    category: 'Frontend',
    aliases: ['tailwind', 'tailwindcss', 'tailwind css'],
    svg: '<path d="M6.5 10.5c.8-2.3 2.5-3.5 5-3.5 3.6 0 4.2 2.7 6 3.1 1.2.3 2.3-.2 3.2-1.4-.8 2.3-2.5 3.5-5 3.5-3.6 0-4.2-2.7-6-3.1-1.2-.3-2.3.2-3.2 1.4zm-3.2 5c.8-2.3 2.5-3.5 5-3.5 3.6 0 4.2 2.7 6 3.1 1.2.3 2.3-.2 3.2-1.4-.8 2.3-2.5 3.5-5 3.5-3.6 0-4.2-2.7-6-3.1-1.2-.3-2.3.2-3.2 1.4z" fill="#38bdf8"/>',
  },
  nodejs: {
    name: 'Node.js',
    short: 'No',
    color: '#68a063',
    bg: 'rgba(104, 160, 99, 0.16)',
    category: 'Backend',
    aliases: ['node', 'node.js', 'nodejs'],
    svg: '<path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1l8-4.6z" fill="rgba(104,160,99,0.2)" stroke="#68a063" stroke-width="1.5"/><text x="12" y="15.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="7.5" fill="#86efac">JS</text>',
  },
  express: {
    name: 'Express.js',
    short: 'Ex',
    color: '#cbd5e1',
    bg: 'rgba(203, 213, 225, 0.12)',
    category: 'Backend',
    aliases: ['express', 'express.js', 'expressjs'],
    svg: '<rect x="3" y="5" width="18" height="14" rx="3" stroke="#cbd5e1" stroke-width="1.3" fill="rgba(15,23,42,0.7)"/><text x="12" y="15" text-anchor="middle" font-family="monospace" font-weight="700" font-size="8.2" fill="#e2e8f0">ex</text>',
  },
  postgresql: {
    name: 'PostgreSQL',
    short: 'PG',
    color: '#336791',
    bg: 'rgba(51, 103, 145, 0.22)',
    category: 'Database',
    aliases: ['postgres', 'postgresql', 'psql'],
    svg: '<ellipse cx="12" cy="7" rx="6.5" ry="2.8" fill="rgba(96,165,250,0.25)" stroke="#60a5fa" stroke-width="1.4"/><path d="M5.5 7v10c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8V7" stroke="#60a5fa" stroke-width="1.4" fill="none"/><path d="M5.5 12c0 1.6 2.9 2.8 6.5 2.8s6.5-1.2 6.5-2.8" stroke="#60a5fa" stroke-width="1.2" fill="none"/>',
  },
  mysql: {
    name: 'MySQL',
    short: 'SQL',
    color: '#00a3c4',
    bg: 'rgba(0, 163, 196, 0.16)',
    category: 'Database',
    aliases: ['mysql', 'sql'],
    svg: '<ellipse cx="12" cy="6.8" rx="6.5" ry="2.7" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" stroke-width="1.4"/><path d="M5.5 6.8v10.4c0 1.5 2.9 2.7 6.5 2.7s6.5-1.2 6.5-2.7V6.8" stroke="#00e5ff" stroke-width="1.4" fill="none"/><text x="12" y="15.2" text-anchor="middle" font-family="monospace" font-weight="700" font-size="5.6" fill="#ffd700">SQL</text>',
  },
  mongodb: {
    name: 'MongoDB',
    short: 'Mg',
    color: '#47a248',
    bg: 'rgba(71, 162, 72, 0.16)',
    category: 'Database',
    aliases: ['mongo', 'mongodb', 'mongoose'],
    svg: '<path d="M12 3c3 3.8 5 7 5 10.2 0 3.2-2 5.7-4.5 6.5L12 21l-.5-1.3C9 18.9 7 16.4 7 13.2 7 10 9 6.8 12 3z" fill="rgba(71,162,72,0.25)" stroke="#4ade80" stroke-width="1.3"/><path d="M12 6v13" stroke="#86efac" stroke-width="1.1"/>',
  },
  redis: {
    name: 'Redis',
    short: 'Rd',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.16)',
    category: 'Database',
    aliases: ['redis'],
    svg: '<path d="M4 10l8-4 8 4-8 4-8-4zm0 4l8 4 8-4" stroke="#f87171" stroke-width="1.5" stroke-linejoin="round" fill="none"/>',
  },
  git: {
    name: 'Git',
    short: 'Git',
    color: '#f05032',
    bg: 'rgba(240, 80, 50, 0.16)',
    category: 'Tools',
    aliases: ['git'],
    svg: '<circle cx="8" cy="7" r="2" fill="#f05032"/><circle cx="16" cy="12" r="2" fill="#f05032"/><circle cx="8" cy="17" r="2" fill="#f05032"/><path d="M8 9v6M9.5 8.2l5 2.8" stroke="#f05032" stroke-width="1.6"/>',
  },
  github: {
    name: 'GitHub',
    short: 'GH',
    color: '#e2e8f0',
    bg: 'rgba(226, 232, 240, 0.12)',
    category: 'Tools',
    aliases: ['github'],
    svg: '<path d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.2-1.3-3.2-1.3-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .8 1.5 2.2 1 2.8.8.1-.6.3-1 .6-1.3-2.1-.2-4.4-1.1-4.4-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.6 0 3.7-2.2 4.5-4.4 4.7.3.3.7.9.7 1.8v2.6c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5z" fill="#e2e8f0"/>',
  },
  python: {
    name: 'Python',
    short: 'Py',
    color: '#3776ab',
    bg: 'rgba(55, 118, 171, 0.2)',
    category: 'Backend',
    aliases: ['python', 'py', 'django', 'flask'],
    svg: '<path d="M12 3c-3 0-4.2 1.3-4.2 3.4v2h4.4v1H6.5C4.5 9.4 3 10.9 3 13.4c0 2.5 1.3 4 3.4 4h1.7v-2.2c0-1.9 1.5-3.3 3.5-3.3h4.2c1.4 0 2.5-1.1 2.5-2.5V6.4C18.3 4.3 16 3 12 3z" fill="#3b82f6"/><path d="M12 21c3 0 4.2-1.3 4.2-3.4v-2h-4.4v-1h5.7c2 0 3.5-1.5 3.5-4 0-2.5-1.3-4-3.4-4h-1.7v2.2c0 1.9-1.5 3.3-3.5 3.3H8.2c-1.4 0-2.5 1.1-2.5 2.5v3c0 2.1 2.3 3.4 6.3 3.4z" fill="#ffd700" opacity="0.9"/>',
  },
  docker: {
    name: 'Docker',
    short: 'Dk',
    color: '#2496ed',
    bg: 'rgba(36, 150, 237, 0.16)',
    category: 'DevOps',
    aliases: ['docker', 'container'],
    svg: '<rect x="5" y="9" width="3" height="2.6" fill="#38bdf8"/><rect x="8.8" y="9" width="3" height="2.6" fill="#38bdf8"/><rect x="12.6" y="9" width="3" height="2.6" fill="#38bdf8"/><rect x="8.8" y="5.8" width="3" height="2.6" fill="#38bdf8"/><path d="M3 12.8h15.5c1.5 0 2.3-.8 2.6-1.8-.3 4.5-3.2 7.5-8.6 7.5-5.6 0-9-2.8-9.5-5.7z" fill="#2496ed"/>',
  },
  graphql: {
    name: 'GraphQL',
    short: 'GQL',
    color: '#e535ab',
    bg: 'rgba(229, 53, 171, 0.15)',
    category: 'Backend',
    aliases: ['graphql', 'gql'],
    svg: '<polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#e535ab" stroke-width="1.4"/><polygon points="12,4 19,16.2 5,16.2" fill="none" stroke="#e535ab" stroke-width="1.1"/>',
  },
  restapi: {
    name: 'REST APIs',
    short: 'API',
    color: '#00e5ff',
    bg: 'rgba(0, 229, 255, 0.14)',
    category: 'Backend',
    aliases: ['rest', 'rest api', 'rest apis', 'api', 'apis'],
    svg: '<circle cx="6" cy="12" r="2.2" stroke="#00e5ff" stroke-width="1.4" fill="none"/><circle cx="18" cy="7" r="2.2" stroke="#00e5ff" stroke-width="1.4" fill="none"/><circle cx="18" cy="17" r="2.2" stroke="#00e5ff" stroke-width="1.4" fill="none"/><path d="M8.1 11.2l7.8-3.4M8.1 12.8l7.8 3.4" stroke="#00e5ff" stroke-width="1.3"/>',
  },
  aws: {
    name: 'AWS',
    short: 'AWS',
    color: '#ff9900',
    bg: 'rgba(255, 153, 0, 0.15)',
    category: 'DevOps',
    aliases: ['aws', 'amazon web services', 'cloud'],
    svg: '<path d="M5 14.5c3.8 2.8 10.2 2.8 14 0" stroke="#ff9900" stroke-width="1.8" stroke-linecap="round" fill="none"/><text x="12" y="12.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="6.8" fill="#fbbf24">AWS</text>',
  },
  linux: {
    name: 'Linux',
    short: 'Lx',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.14)',
    category: 'DevOps',
    aliases: ['linux', 'ubuntu', 'bash', 'shell'],
    svg: '<rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="#fbbf24" stroke-width="1.4" fill="rgba(15,23,42,0.75)"/><path d="M7.5 10l3 2-3 2M12 14.5h4.5" stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  figma: {
    name: 'Figma',
    short: 'Fg',
    color: '#a259ff',
    bg: 'rgba(162, 89, 255, 0.16)',
    category: 'Design',
    aliases: ['figma', 'ui/ux', 'ui'],
    svg: '<circle cx="14.5" cy="12" r="2.6" fill="#1abcfe"/><path d="M9.5 4h2.5v5.2H9.5a2.6 2.6 0 0 1 0-5.2z" fill="#f24e1e"/><path d="M12 4h2.5a2.6 2.6 0 1 1 0 5.2H12V4z" fill="#ff7262"/><path d="M9.5 9.2H12v5.2H9.5a2.6 2.6 0 0 1 0-5.2z" fill="#a259ff"/><path d="M9.5 14.4H12V17a2.6 2.6 0 1 1-2.5-2.6z" fill="#0acf83"/>',
  },
  photoshop: {
    name: 'Photoshop',
    short: 'Ps',
    color: '#31a8ff',
    bg: 'rgba(49, 168, 255, 0.18)',
    category: 'Design',
    aliases: ['photoshop', 'adobe photoshop', 'ps'],
    svg: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#001e36" stroke="#31a8ff" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#31a8ff">Ps</text>',
  },
  illustrator: {
    name: 'Illustrator',
    short: 'Ai',
    color: '#ff9a00',
    bg: 'rgba(255, 154, 0, 0.18)',
    category: 'Design',
    aliases: ['illustrator', 'adobe illustrator', 'ai'],
    svg: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#330000" stroke="#ff9a00" stroke-width="1.4"/><text x="12" y="15.8" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.5" fill="#ff9a00">Ai</text>',
  },
  vscode: {
    name: 'VS Code',
    short: 'VS',
    color: '#007acc',
    bg: 'rgba(0, 122, 204, 0.18)',
    category: 'Tools',
    aliases: ['vs code', 'vscode', 'visual studio code'],
    svg: '<path d="M16.5 3.5L7 12.2l-3-2.3-1.5 1L5.8 14l-3.3 3.1 1.5 1 3-2.3 9.5 8.7L21 22V6l-4.5-2.5z" fill="#007acc" opacity="0.25"/><path d="M16.5 3.5L7.5 12l9 8.5 3.5-1.7V5.2l-3.5-1.7z" stroke="#38bdf8" stroke-width="1.3" fill="none"/>',
  },
  stripe: {
    name: 'Stripe',
    short: 'St',
    color: '#635bff',
    bg: 'rgba(99, 91, 255, 0.18)',
    category: 'Backend',
    aliases: ['stripe'],
    svg: '<rect x="3" y="5" width="18" height="14" rx="2.5" stroke="#818cf8" stroke-width="1.4" fill="rgba(99,91,255,0.16)"/><text x="12" y="15" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9" fill="#c7d2fe">S</text>',
  },
  socketio: {
    name: 'Socket.io',
    short: 'IO',
    color: '#00e5ff',
    bg: 'rgba(0, 229, 255, 0.14)',
    category: 'Backend',
    aliases: ['socket.io', 'socketio', 'websocket', 'websockets'],
    svg: '<circle cx="12" cy="12" r="8.5" stroke="#00e5ff" stroke-width="1.4" fill="none"/><path d="M13 6l-4 7h4l-2 5 5-7h-4l1-5z" fill="#00e5ff"/>',
  },
  jwt: {
    name: 'JWT',
    short: 'JWT',
    color: '#fb015b',
    bg: 'rgba(251, 1, 91, 0.14)',
    category: 'Backend',
    aliases: ['jwt', 'auth', 'json web token'],
    svg: '<circle cx="12" cy="12" r="8.5" stroke="#f472b6" stroke-width="1.3" fill="none"/><path d="M12 6v12M6.8 9l10.4 6M17.2 9L6.8 15" stroke="#00e5ff" stroke-width="1.4" stroke-linecap="round"/>',
  },
};

export function normalizeTechKey(raw = '') {
  return String(raw).trim().toLowerCase();
}

export function getTechMeta(rawName = '') {
  const key = normalizeTechKey(rawName);
  if (!key) {
    return {
      id: 'code',
      name: 'Code',
      short: '</>',
      color: '#00e5ff',
      bg: 'rgba(0, 229, 255, 0.12)',
      category: 'Tech',
      svg: '<path d="M8.5 8L4 12l4.5 4M15.5 8l4.5 4-4.5 4M13.5 6l-3 12" stroke="#00e5ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    };
  }

  for (const [id, meta] of Object.entries(TECH_META)) {
    if (meta.aliases.some((alias) => key === alias || key.includes(alias))) {
      return { id, ...meta };
    }
  }

  const label = rawName.trim();
  const short = label.length <= 3 ? label.toUpperCase() : label.slice(0, 2).toUpperCase();
  return {
    id: key.replace(/[^a-z0-9]+/g, '-'),
    name: label,
    short,
    color: '#00e5ff',
    bg: 'rgba(0, 229, 255, 0.12)',
    category: 'Tech',
    svg: `<rect x="3" y="3" width="18" height="18" rx="4" stroke="#00e5ff" stroke-width="1.3" fill="rgba(0,229,255,0.08)"/><text x="12" y="15.2" text-anchor="middle" font-family="monospace" font-weight="700" font-size="7.5" fill="#e0f2fe">${short.replace(/[<>&]/g, '')}</text>`,
  };
}

export function TechIcon({ name, size = 20, className = '' }) {
  const meta = getTechMeta(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: meta.svg }}
    />
  );
}

/**
 * Generates an offscreen Image object from an SVG string for high-FPS Canvas particle drawing.
 */
export function createSvgSprite(svgInner, size = 64, ringColor = '#00e5ff', label = '') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Soft badge circle background
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6, 12, 26, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ringColor;
  ctx.shadowColor = ringColor;
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.restore();

  if (label && !svgInner) {
    ctx.save();
    ctx.fillStyle = ringColor;
    ctx.font = `700 ${Math.round(size * 0.28)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
    ctx.restore();
    return canvas;
  }

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${svgInner}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  img.onload = () => {
    const pad = size * 0.21;
    const drawSize = size - pad * 2;
    ctx.drawImage(img, pad, pad, drawSize, drawSize);
  };

  return canvas;
}

/**
 * Returns the intro technology sprite pool.
 * Includes Python ONLY if present in actual portfolio skills or projects.
 */
export function buildIntroTechSprites(hasPython = false) {
  const keys = [
    'html5',
    'css3',
    'javascript',
    'react',
    'nodejs',
    'express',
    'postgresql',
    'mysql',
    'typescript',
    'git',
    'github',
  ];
  if (hasPython) keys.push('python');

  return keys.map((key) => {
    const meta = TECH_META[key];
    return {
      key,
      name: meta.name,
      color: meta.color,
      canvas: createSvgSprite(meta.svg, 64, meta.color),
    };
  });
}

export const CODE_SYMBOLS = [
  '</>',
  '{ }',
  '< >',
  '$_',
  '>_',
  '=>',
  'const',
  'async',
  '( )',
  '[ ]',
  'API',
  'SQL',
  '01',
];

export function matchesTechFilter(project, techName) {
  if (!techName) return true;
  const target = normalizeTechKey(techName);
  const stack = normalizeTechKey(project.tech_stack || '');
  if (!stack) return false;

  const meta = getTechMeta(techName);
  if (meta.aliases) {
    return meta.aliases.some((alias) => stack.includes(alias));
  }
  return stack.includes(target);
}
