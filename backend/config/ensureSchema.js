const db = require('./db');

async function ensureColumn(table, column, definition) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS cnt
     FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [table, column]
  );
  if (rows[0].cnt === 0) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    console.log(`[schema] Added ${table}.${column}`);
  }
}

/**
 * Safely creates upgrade tables and optional columns on startup.
 * Never drops or modifies existing data; errors are logged cleanly so server still starts.
 */
async function ensureUpgradeSchema() {
  try {
    // Independent About Me profile image (does not affect Hero profile_image)
    await ensureColumn('profile', 'about_image', 'VARCHAR(500) NULL');

    // Projects case study & admin controls
    await ensureColumn('projects', 'slug', 'VARCHAR(180) NULL UNIQUE');
    await ensureColumn('projects', 'is_featured', 'BOOLEAN DEFAULT FALSE');
    await ensureColumn('projects', 'published', 'BOOLEAN DEFAULT TRUE');
    await ensureColumn('projects', 'role', 'VARCHAR(150) NULL');
    await ensureColumn('projects', 'problem', 'TEXT NULL');
    await ensureColumn('projects', 'solution', 'TEXT NULL');
    await ensureColumn('projects', 'features', 'TEXT NULL');
    await ensureColumn('projects', 'architecture', 'TEXT NULL');
    await ensureColumn('projects', 'challenges', 'TEXT NULL');
    await ensureColumn('projects', 'screenshots', 'TEXT NULL');
    await ensureColumn('projects', 'seo_title', 'VARCHAR(180) NULL');
    await ensureColumn('projects', 'seo_description', 'VARCHAR(320) NULL');

    // Ensure site_settings table exists before adding upgrade columns
    await db.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INT PRIMARY KEY AUTO_INCREMENT,
        stats_years INT DEFAULT 5,
        stats_projects INT DEFAULT 30,
        stats_clients INT DEFAULT 15,
        stats_technologies INT DEFAULT 10,
        contact_location VARCHAR(255) DEFAULT 'Ethiopia, DD',
        contact_email VARCHAR(255) DEFAULT 'naniabdi2504@gmail.com',
        contact_phone VARCHAR(50) DEFAULT '+251925045213',
        social_github VARCHAR(255),
        social_linkedin VARCHAR(255),
        social_twitter VARCHAR(255),
        availability_status VARCHAR(40) DEFAULT 'open_opportunities',
        availability_note VARCHAR(200) NULL,
        seo_title VARCHAR(180) NULL,
        seo_description VARCHAR(320) NULL,
        seo_og_image VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Site settings availability & SEO controls (for pre-existing tables)
    await ensureColumn('site_settings', 'availability_status', "VARCHAR(40) DEFAULT 'open_opportunities'");
    await ensureColumn('site_settings', 'availability_note', 'VARCHAR(200) NULL');
    await ensureColumn('site_settings', 'seo_title', 'VARCHAR(180) NULL');
    await ensureColumn('site_settings', 'seo_description', 'VARCHAR(320) NULL');
    await ensureColumn('site_settings', 'seo_og_image', 'VARCHAR(500) NULL');

    // Upgrade tables
    await db.query(`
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
      )
    `);

    await db.query(`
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
      )
    `);

    await db.query(`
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
      )
    `);

    await db.query(`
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
      )
    `);

    // Upgrade columns for pre-existing testimonials tables (non-destructive)
    await ensureColumn('testimonials', 'email', 'VARCHAR(255) NULL');
    await ensureColumn('testimonials', 'photo_url', 'VARCHAR(500) NULL');
    await ensureColumn('testimonials', 'status', "ENUM('PENDING', 'APPROVED', 'REJECTED', 'DRAFT') NOT NULL DEFAULT 'APPROVED'");
    await ensureColumn('testimonials', 'is_featured', 'BOOLEAN DEFAULT FALSE');
    await ensureColumn('testimonials', 'created_by', "ENUM('CLIENT', 'ADMIN') NOT NULL DEFAULT 'ADMIN'");
    await ensureColumn('testimonials', 'approved_at', 'TIMESTAMP NULL');

    // Sync unpublished legacy rows without approved_at to DRAFT safely
    await db.query(
      `UPDATE testimonials SET status = 'DRAFT' WHERE published = FALSE AND status = 'APPROVED' AND approved_at IS NULL`
    );

    // Testimonial reactions (one reaction per visitor hash per testimonial)
    await db.query(`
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
      )
    `);

    // Project reactions (one reaction per visitor hash per project)
    await db.query(`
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
      )
    `);

    // Contact messages table & workflow upgrade columns (reuses existing contacts table)
    await db.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(255) NOT NULL,
        subject VARCHAR(200),
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        status ENUM('NEW', 'READ', 'REPLIED', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
        notification_status ENUM('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
        notification_error TEXT NULL,
        notification_sent_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await ensureColumn('contacts', 'status', "ENUM('NEW', 'READ', 'REPLIED', 'ARCHIVED') NOT NULL DEFAULT 'NEW'");
    await ensureColumn('contacts', 'notification_status', "ENUM('PENDING', 'SENT', 'FAILED', 'SKIPPED') NOT NULL DEFAULT 'PENDING'");
    await ensureColumn('contacts', 'notification_error', 'TEXT NULL');
    await ensureColumn('contacts', 'notification_sent_at', 'TIMESTAMP NULL');
    await ensureColumn('contacts', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');

    // Sync legacy read rows to READ status safely
    await db.query(`UPDATE contacts SET status = 'READ' WHERE is_read = TRUE AND status = 'NEW'`);

    await db.query(`
      CREATE TABLE IF NOT EXISTS analytics_events (
        id INT PRIMARY KEY AUTO_INCREMENT,
        event_type ENUM('project_view', 'live_demo_click', 'github_click', 'resume_download', 'contact_submit') NOT NULL,
        target_id VARCHAR(80) NULL,
        target_label VARCHAR(160) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_event_type (event_type),
        INDEX idx_created_at (created_at)
      )
    `);

    // GitHub integration settings (single-row config, persisted in MySQL)
    await db.query(`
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
      )
    `);

    // Per-repository portfolio overrides (featured, hidden, custom description, cover image, order)
    await db.query(`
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
      )
    `);

    console.log('[schema] Upgrade schema verified.');
  } catch (err) {
    console.warn('[schema] Skipped auto-migration:', err.message);
  }
}

module.exports = ensureUpgradeSchema;
