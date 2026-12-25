const cors = require('cors');

const DEFAULT_ALLOWED_ORIGINS = [
  'https://firo.pro.et',
  'https://www.firo.pro.et',
  'https://firo-portifolio.vercel.app',
  'https://firo-portfolio.vercel.app',
  'https://my-portifolio-three-theta.vercel.app',
  'http://localhost:3000',
];

function normalizeOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

function getAllowedOrigins() {
  const envOrigins = [
    process.env.CLIENT_URL,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ]
    .map(normalizeOrigin)
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));
}

function createCorsOptions() {
  const allowedOrigins = getAllowedOrigins();

  return {
    origin: (origin, callback) => {
      // Allow non-browser clients (curl, Postman, mobile apps, health checks)
      if (!origin) return callback(null, true);

      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      const err = new Error(`Origin not allowed by CORS: ${normalized}`);
      err.statusCode = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Visitor-Id'],
    credentials: true,
    optionsSuccessStatus: 204,
  };
}

function createCorsMiddleware() {
  return cors(createCorsOptions());
}

module.exports = {
  DEFAULT_ALLOWED_ORIGINS,
  normalizeOrigin,
  getAllowedOrigins,
  createCorsOptions,
  createCorsMiddleware,
};
