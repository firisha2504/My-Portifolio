-- =================================================================
-- FIROMSA PORTFOLIO — FULL PROFESSIONAL UPGRADE MIGRATION
-- Safe to run multiple times on MySQL 8+ (Clever Cloud / local MySQL)
-- =================================================================

-- Safe migration note: ensureSchema.js also auto-adds profile.about_image VARCHAR(500) NULL

-- 1. Design Gallery Items (Logo, Branding, Posters, UI/UX, Ps, Ai)
CREATE TABLE IF NOT EXISTS design_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL,
  description TEXT,
  image_url VARCHAR(500) NOT NULL,
  client_name VARCHAR(120),
  tools VARCHAR(255),
  display_order INT DEFAULT 0,
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Services Offered
CREATE TABLE IF NOT EXISTS services (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(24) DEFAULT '⚡',
  deliverables TEXT,
  display_order INT DEFAULT 0,
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Education, Experience, Freelance Milestones & Certifications Timeline
CREATE TABLE IF NOT EXISTS timeline_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  type ENUM('education', 'experience', 'freelance', 'certification', 'achievement') NOT NULL DEFAULT 'experience',
  title VARCHAR(150) NOT NULL,
  organization VARCHAR(150),
  period VARCHAR(80),
  description TEXT,
  display_order INT DEFAULT 0,
  published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Client Testimonials
CREATE TABLE IF NOT EXISTS testimonials (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NULL,
  role VARCHAR(120),
  company VARCHAR(120),
  quote TEXT NOT NULL,
  project_title VARCHAR(150),
  photo_url VARCHAR(500) NULL,
  rating TINYINT NULL DEFAULT 5,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'DRAFT') NOT NULL DEFAULT 'APPROVED',
  is_featured BOOLEAN DEFAULT FALSE,
  created_by ENUM('CLIENT', 'ADMIN') NOT NULL DEFAULT 'ADMIN',
  published BOOLEAN DEFAULT TRUE,
  approved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4b. Testimonial Reactions (one reaction per visitor hash per testimonial)
CREATE TABLE IF NOT EXISTS testimonial_reactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  testimonial_id INT NOT NULL,
  visitor_identifier_hash CHAR(64) NOT NULL,
  reaction_type ENUM('love', 'like', 'applause', 'awesome', 'amazing') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_testimonial_visitor (testimonial_id, visitor_identifier_hash),
  INDEX idx_testimonial_reaction (testimonial_id, reaction_type),
  CONSTRAINT fk_tr_testimonial FOREIGN KEY (testimonial_id) REFERENCES testimonials(id) ON DELETE CASCADE
);

-- 5. Privacy-Conscious Anonymous Analytics Events (no IP, no UA, no PII)
CREATE TABLE IF NOT EXISTS analytics_events (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_type ENUM('project_view', 'live_demo_click', 'github_click', 'resume_download', 'contact_submit') NOT NULL,
  target_id VARCHAR(80) NULL,
  target_label VARCHAR(160) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_event_type (event_type),
  INDEX idx_created_at (created_at)
);

-- 6. GitHub Integration Settings (single-row config)
CREATE TABLE IF NOT EXISTS github_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100) NOT NULL DEFAULT 'firisha2504',
  enabled BOOLEAN DEFAULT TRUE,
  auto_sync BOOLEAN DEFAULT TRUE,
  include_forks BOOLEAN DEFAULT FALSE,
  include_archived BOOLEAN DEFAULT FALSE,
  max_repos INT DEFAULT 12,
  last_synced_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 7. GitHub Repository Portfolio Overrides
CREATE TABLE IF NOT EXISTS github_repo_overrides (
  id INT PRIMARY KEY AUTO_INCREMENT,
  repo_name VARCHAR(150) NOT NULL UNIQUE,
  repo_full_name VARCHAR(255) NULL,
  is_featured BOOLEAN DEFAULT FALSE,
  is_hidden BOOLEAN DEFAULT FALSE,
  custom_description TEXT NULL,
  cover_image_url VARCHAR(500) NULL,
  display_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 8. Project Reactions (one reaction per visitor hash per project)
CREATE TABLE IF NOT EXISTS project_reactions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  project_id INT NOT NULL,
  visitor_identifier_hash CHAR(64) NOT NULL,
  reaction_type ENUM('love', 'like', 'applause', 'awesome', 'amazing') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_project_visitor (project_id, visitor_identifier_hash),
  INDEX idx_project_reaction (project_id, reaction_type),
  CONSTRAINT fk_pr_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 9. Contact Messages Upgrade (reuses existing contacts table)
ALTER TABLE contacts
  ADD COLUMN IF NOT EXISTS status ENUM('NEW', 'READ', 'REPLIED', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
  ADD COLUMN IF NOT EXISTS notification_status ENUM('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS notification_error TEXT NULL,
  ADD COLUMN IF NOT EXISTS notification_sent_at TIMESTAMP NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

UPDATE contacts SET status = 'READ' WHERE is_read = TRUE AND status = 'NEW';
