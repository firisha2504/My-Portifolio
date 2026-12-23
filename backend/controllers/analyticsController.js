const db = require('../config/db');

const ALLOWED_EVENTS = new Set([
  'project_view',
  'live_demo_click',
  'github_click',
  'resume_download',
  'contact_submit',
]);

exports.trackEvent = async (req, res) => {
  try {
    const { event_type, target_id, target_label } = req.body || {};
    if (!ALLOWED_EVENTS.has(event_type)) {
      return res.status(400).json({ success: false, message: 'Invalid event type' });
    }

    const safeTargetId = target_id ? String(target_id).slice(0, 80) : null;
    const safeLabel = target_label ? String(target_label).slice(0, 160) : null;

    await db.query(
      'INSERT INTO analytics_events (event_type, target_id, target_label) VALUES (?, ?, ?)',
      [event_type, safeTargetId, safeLabel]
    );

    res.status(201).json({ success: true });
  } catch (error) {
    // Non-blocking anonymous analytics — never break caller UX
    res.status(200).json({ success: false });
  }
};

exports.getSummary = async (req, res, next) => {
  try {
    const [totalsRows] = await db.query(
      `SELECT event_type, COUNT(*) AS total
       FROM analytics_events
       GROUP BY event_type`
    );

    const totals = {
      project_view: 0,
      live_demo_click: 0,
      github_click: 0,
      resume_download: 0,
      contact_submit: 0,
    };
    totalsRows.forEach((row) => {
      if (row.event_type in totals) totals[row.event_type] = Number(row.total);
    });

    const [topProjects] = await db.query(
      `SELECT
         COALESCE(target_label, target_id, 'Unknown') AS label,
         SUM(event_type = 'project_view') AS views,
         SUM(event_type = 'live_demo_click') AS demo_clicks,
         SUM(event_type = 'github_click') AS github_clicks
       FROM analytics_events
       WHERE event_type IN ('project_view', 'live_demo_click', 'github_click')
       GROUP BY target_id, target_label
       ORDER BY views DESC, demo_clicks DESC
       LIMIT 10`
    );

    const [recentTrend] = await db.query(
      `SELECT DATE(created_at) AS day, COUNT(*) AS events
       FROM analytics_events
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY DATE(created_at)
       ORDER BY day ASC`
    );

    res.json({
      success: true,
      data: {
        totals,
        topProjects,
        recentTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};
