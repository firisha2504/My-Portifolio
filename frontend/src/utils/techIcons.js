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
    svg: '<circle cx="12" cy="12" r="9.2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M8.6 15.8V8.2l7.4 9.5M15.4 8.2v4.6" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  vite: {
    name: 'Vite',
    short: 'Vt',
    color: '#646cff',
    bg: 'rgba(100, 108, 255, 0.16)',
    category: 'Frontend',
    aliases: ['vite', 'vitejs'],
    svg: '<path d="M21 4.2L12.5 19.6a.6.6 0 0 1-1 0L3 4.2a.6.6 0 0 1 .6-.9l8.4 1.5 8.4-1.5a.6.6 0 0 1 .6.9z" fill="#646cff"/><path d="M15.2 2.4L9.7 3.5a.4.4 0 0 0-.3.4l-.4 6.2a.4.4 0 0 0 .5.4l1.5-.3a.4.4 0 0 1 .5.5l-.4 2.2a.4.4 0 0 0 .5.5l1-.3a.4.4 0 0 1 .5.5l-.8 3.6c-.1.2.2.3.4.1l3.6-7.2a.4.4 0 0 0-.4-.6l-1.6.3a.4.4 0 0 1-.4-.5l1.3-4.3a.4.4 0 0 0-.4-.6z" fill="#ffd62e"/>',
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
    color: '#5fa04e',
    bg: 'rgba(95, 160, 78, 0.16)',
    category: 'Backend',
    aliases: ['node', 'node.js', 'nodejs'],
    svg: '<path d="M12 2.2l8.5 4.9v9.8L12 21.8l-8.5-4.9V7.1L12 2.2z" fill="#5fa04e"/><path d="M12 6.8l4.5 2.6v5.2L12 17.2l-4.5-2.6V9.4L12 6.8z" fill="#09090b" opacity="0.22"/><text x="12" y="14.9" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="6.8" fill="#ffffff">JS</text>',
  },
  express: {
    name: 'Express.js',
    short: 'Ex',
    color: '#cbd5e1',
    bg: 'rgba(203, 213, 225, 0.12)',
    category: 'Backend',
    aliases: ['express', 'express.js', 'expressjs'],
    svg: '<rect x="2.6" y="5" width="18.8" height="14" rx="3" stroke="currentColor" stroke-width="1.4" fill="none"/><text x="12" y="15.1" text-anchor="middle" font-family="Arial,sans-serif" font-weight="600" font-size="8.6" fill="currentColor">ex</text>',
  },
  postgresql: {
    name: 'PostgreSQL',
    short: 'PG',
    color: '#4169e1',
    bg: 'rgba(65, 105, 225, 0.18)',
    category: 'Database',
    aliases: ['postgres', 'postgresql', 'psql'],
    svg: '<path d="M16.9 10.6c.4-2.8-.6-5.2-2.7-6.2-1.2-.5-2.6-.5-3.9 0-1.5-.6-3.4-.3-4.6.9-1.9 1.9-1.9 5.3-1.2 8.2.5 2 1.8 3.8 3.4 3.6.7-.1 1.2-.5 1.6-1.1.3 1.5.5 3.1 1.6 3.7 1.1.6 2.5-.1 3-1.4.4-1.2.4-2.8.5-4.1.9.3 2 .2 2.7-.4.9-.8 1.2-2.4-.4-3.2z" fill="#336791" stroke="#60a5fa" stroke-width="0.9"/><circle cx="9.6" cy="9.2" r="0.9" fill="#ffffff"/><circle cx="14.1" cy="9.2" r="0.9" fill="#ffffff"/><path d="M11.8 11.2c-.6 1.7-.7 3.8-.1 5.4" stroke="#e0f2fe" stroke-width="1.1" stroke-linecap="round" fill="none"/>',
  },
  mysql: {
    name: 'MySQL',
    short: 'SQL',
    color: '#00758f',
    bg: 'rgba(0, 117, 143, 0.18)',
    category: 'Database',
    aliases: ['mysql', 'sql'],
    svg: '<path d="M4.2 15.8c2.2-1.4 3.7-4.1 4.2-6.8.4-2.2 1.8-4.4 4.2-4.8 1.6-.3 3.2.5 4.2 1.7.7.8 1.2 1.8 1.9 2.5.4.4.9.6 1.3.7-.7.5-1.6.7-2.4.5-.8-.2-1.5-.8-2-1.4-.5-.6-1.1-1.3-2-1.4-1.3-.2-2.3.8-2.8 2-.5 1.3-.8 2.8-1.6 4-.9 1.5-2.3 2.5-3.8 3-.4.1-.8.2-1.2 0z" fill="#00758f"/><path d="M7.8 17.8c3.2 1.5 7.4 1.6 10.6-.2" stroke="#f29111" stroke-width="1.7" stroke-linecap="round" fill="none"/><circle cx="14.1" cy="7.6" r="0.7" fill="#ffffff"/>',
  },
  mongodb: {
    name: 'MongoDB',
    short: 'Mg',
    color: '#47a248',
    bg: 'rgba(71, 162, 72, 0.16)',
    category: 'Database',
    aliases: ['mongo', 'mongodb', 'mongoose'],
    svg: '<path d="M12 2.4c.5 1.8 4.9 4.7 4.9 10.1 0 3.7-2 6.5-4.3 7.6L12 21.6l-.6-1.5c-2.3-1.1-4.3-3.9-4.3-7.6C7.1 7.1 11.5 4.2 12 2.4z" fill="#47a248"/><path d="M12 4.6v15.4" stroke="#d9f99d" stroke-width="1.1" stroke-linecap="round"/>',
  },
  redis: {
    name: 'Redis',
    short: 'Rd',
    color: '#ff4438',
    bg: 'rgba(255, 68, 56, 0.16)',
    category: 'Database',
    aliases: ['redis'],
    svg: '<path d="M3.2 9.2L12 5.2l8.8 4L12 13.2 3.2 9.2z" fill="#ff4438"/><path d="M3.2 12.6L12 16.6l8.8-4" stroke="#dc2626" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M3.2 15.8L12 19.8l8.8-4" stroke="#b91c1c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="12" cy="9.1" r="1.1" fill="#ffffff"/>',
  },
  git: {
    name: 'Git',
    short: 'Git',
    color: '#f05032',
    bg: 'rgba(240, 80, 50, 0.16)',
    category: 'Tools',
    aliases: ['git'],
    svg: '<path d="M21.4 10.9L13.1 2.6a1.5 1.5 0 0 0-2.2 0L9.1 4.4l2.2 2.2a1.7 1.7 0 0 1 2.1 2.1l2.1 2.1a1.7 1.7 0 1 1-1.1 1.1l-2-2v5.1a1.7 1.7 0 1 1-1.4-.1V9.7a1.7 1.7 0 0 1-.9-2.2L7.9 5.3 2.6 10.9a1.5 1.5 0 0 0 0 2.2l8.3 8.3a1.5 1.5 0 0 0 2.2 0l8.3-8.3a1.5 1.5 0 0 0 0-2.2z" fill="#f05032"/>',
  },
  github: {
    name: 'GitHub',
    short: 'GH',
    color: '#e2e8f0',
    bg: 'rgba(226, 232, 240, 0.12)',
    category: 'Tools',
    aliases: ['github'],
    svg: '<path d="M12 2.4a9.6 9.6 0 0 0-3 18.7c.5.1.7-.2.7-.5v-1.7c-2.7.6-3.3-1.3-3.3-1.3-.4-1.1-1-1.4-1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .8 1.5 2.2 1 2.8.8.1-.6.3-1 .6-1.3-2.1-.2-4.4-1.1-4.4-4.7 0-1 .4-1.9 1-2.6-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.6 1a9 9 0 0 1 4.8 0c1.8-1.3 2.6-1 2.6-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.6 0 3.7-2.2 4.5-4.4 4.7.3.3.7.9.7 1.8v2.6c0 .3.2.6.7.5A9.6 9.6 0 0 0 12 2.4z" fill="currentColor"/>',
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
    svg: '<text x="12" y="12.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="7.4" fill="currentColor">aws</text><path d="M5 15.2c3.8 2.6 10.2 2.6 14 0M17.2 14.6l2 .5-.7 1.9" stroke="#ff9900" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  },
  linux: {
    name: 'Linux',
    short: 'Lx',
    color: '#fbbf24',
    bg: 'rgba(251, 191, 36, 0.14)',
    category: 'DevOps',
    aliases: ['linux', 'ubuntu', 'bash', 'shell'],
    svg: '<ellipse cx="12" cy="14" rx="5.2" ry="6.2" fill="#18181b" stroke="currentColor" stroke-width="0.9"/><ellipse cx="12" cy="14.9" rx="3.3" ry="4.4" fill="#fafafa"/><circle cx="12" cy="7.4" r="3.4" fill="#18181b" stroke="currentColor" stroke-width="0.8"/><circle cx="10.8" cy="7.1" r="0.65" fill="#fafafa"/><circle cx="13.2" cy="7.1" r="0.65" fill="#fafafa"/><path d="M10.5 8.6l1.5 1.1 1.5-1.1" fill="#fbbf24"/><ellipse cx="9.2" cy="19.8" rx="2.1" ry="1.1" fill="#f59e0b"/><ellipse cx="14.8" cy="19.8" rx="2.1" ry="1.1" fill="#f59e0b"/>',
  },
  postman: {
    name: 'Postman',
    short: 'Pm',
    color: '#ff6c37',
    bg: 'rgba(255, 108, 55, 0.16)',
    category: 'Tools',
    aliases: ['postman'],
    svg: '<circle cx="12" cy="12" r="9.2" fill="#ff6c37"/><path d="M15.4 7.7L9.5 13.6l1.6 1.6 5.9-5.9a1.1 1.1 0 0 0-1.6-1.6z" fill="#ffffff"/><circle cx="15.2" cy="8.9" r="0.9" fill="#ff6c37"/><path d="M9 14.2l-1.5 3.1 3.1-1.5" fill="#ffffff"/>',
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

  // Pass 1: exact alias match (prevents "tailwind css" matching "css")
  for (const [id, meta] of Object.entries(TECH_META)) {
    if (meta.aliases.some((alias) => key === alias)) {
      return { id, ...meta };
    }
  }

  // Pass 2: longest substring alias match (most specific logo wins)
  let best = null;
  let bestLen = 0;
  for (const [id, meta] of Object.entries(TECH_META)) {
    for (const alias of meta.aliases) {
      if (key.includes(alias) && alias.length > bestLen) {
        best = { id, ...meta };
        bestLen = alias.length;
      }
    }
  }
  if (best) return best;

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
