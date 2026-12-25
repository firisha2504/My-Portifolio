const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const { createCorsMiddleware } = require('./config/cors');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const projectRoutes = require('./routes/projectRoutes');
const contactRoutes = require('./routes/contactRoutes');
const skillRoutes = require('./routes/skillRoutes');
const contentRoutes = require('./routes/contentRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const githubRoutes = require('./routes/githubRoutes');
const {
  publicRouter: testimonialPublicRoutes,
  adminRouter: testimonialAdminRoutes,
} = require('./routes/testimonialRoutes');
const ensureUpgradeSchema = require('./config/ensureSchema');
const errorHandler = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/security');

const app = express();

// Trust proxy for Render/Railway deployment
app.set('trust proxy', 1);

// CORS middleware MUST run before body parsers, rate limiters, and routes
const corsMiddleware = createCorsMiddleware();
app.use(corsMiddleware);
app.options('*', corsMiddleware);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Rate limiting
app.use('/api/', apiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/testimonials', testimonialPublicRoutes);
app.use('/api/admin/testimonials', testimonialAdminRoutes);

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  ensureUpgradeSchema();
});
