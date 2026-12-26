const db = require('../config/db');
const { validationResult } = require('express-validator');
const ensureUpgradeSchema = require('../config/ensureSchema');
const {
  sendEmail,
  sendContactNotificationEmail,
  isEmailConfigured,
  escapeHtml,
} = require('../config/email');

const VALID_STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED'];

function isMissingSchemaError(err) {
  return err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR');
}

async function withSchemaRetry(fn) {
  try {
    return await fn();
  } catch (err) {
    if (isMissingSchemaError(err)) {
      await ensureUpgradeSchema();
      return fn();
    }
    throw err;
  }
}

function sanitizeText(input, maxLen = 255) {
  if (input === undefined || input === null) return '';
  return String(input)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen);
}

function formatContact(row) {
  const status = VALID_STATUSES.includes(row.status)
    ? row.status
    : (row.is_read ? 'READ' : 'NEW');
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    sender_name: row.name,
    sender_email: row.email,
    subject: row.subject || '',
    message: row.message,
    is_read: status !== 'NEW',
    status,
    notification_status: row.notification_status || 'PENDING',
    notification_error: row.notification_error || null,
    notification_sent_at: row.notification_sent_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at || row.created_at,
  };
}

/**
 * Attempts to deliver owner email notification and records result on the contacts row.
 * Never throws—database message always remains saved even if notification fails.
 */
async function deliverNotificationAndRecord(contact) {
  if (!isEmailConfigured()) {
    const reason = 'No email provider configured (set RESEND_API_KEY, BREVO_API_KEY, or SMTP credentials).';
    console.warn(`[Contact Notification] Skipped for #${contact.id}: ${reason}`);
    await db.query(
      `UPDATE contacts SET notification_status = 'SKIPPED', notification_error = ? WHERE id = ?`,
      [reason, contact.id]
    ).catch(() => {});
    return { sent: false, status: 'SKIPPED', error: reason };
  }

  try {
    const result = await sendContactNotificationEmail(contact);
    await db.query(
      `UPDATE contacts
       SET notification_status = 'SENT', notification_error = NULL, notification_sent_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [contact.id]
    ).catch(() => {});
    return { sent: true, status: 'SENT', provider: result.provider, messageId: result.messageId };
  } catch (err) {
    const reason = String(err.message || 'Email notification failed').slice(0, 500);
    console.error(`[Contact Notification] Failed for #${contact.id}: ${reason}`);
    await db.query(
      `UPDATE contacts SET notification_status = 'FAILED', notification_error = ? WHERE id = ?`,
      [reason, contact.id]
    ).catch(() => {});
    return { sent: false, status: 'FAILED', error: reason };
  }
}

exports.createContact = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
        errors: errors.array(),
      });
    }

    // Honeypot anti-spam trap: silently succeed if a bot filled the hidden website field
    if (req.body.website && String(req.body.website).trim() !== '') {
      return res.status(201).json({ success: true, message: 'Message sent successfully.' });
    }

    const cleanName = sanitizeText(req.body.name, 120);
    const cleanEmail = sanitizeText(req.body.email, 255).toLowerCase();
    const cleanSubject = sanitizeText(req.body.subject, 200) || null;
    const cleanMessage = sanitizeText(req.body.message, 5000);

    if (!cleanName || !cleanEmail || cleanMessage.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid name, email address, and message (at least 10 characters).',
      });
    }

    // Prevent accidental repeated/duplicate submissions within the last 10 minutes
    const duplicate = await withSchemaRetry(async () => {
      const [rows] = await db.query(
        `SELECT id FROM contacts
         WHERE LOWER(email) = ? AND LOWER(TRIM(message)) = LOWER(TRIM(?))
           AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
         LIMIT 1`,
        [cleanEmail, cleanMessage]
      );
      return rows.length > 0;
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Your message was already received recently. Thank you for reaching out!',
      });
    }

    // Always save message in MySQL FIRST before attempting email notification
    const insertResult = await withSchemaRetry(async () => {
      const [result] = await db.query(
        `INSERT INTO contacts (name, email, subject, message, is_read, status, notification_status)
         VALUES (?, ?, ?, ?, FALSE, 'NEW', 'PENDING')`,
        [cleanName, cleanEmail, cleanSubject, cleanMessage]
      );
      return result;
    });

    const savedContact = {
      id: insertResult.insertId,
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      created_at: new Date().toISOString(),
    };

    // Log anonymous contact submission analytics (non-blocking)
    db.query(
      'INSERT INTO analytics_events (event_type, target_label) VALUES (?, ?)',
      ['contact_submit', cleanSubject ? cleanSubject.slice(0, 160) : 'General Inquiry']
    ).catch(() => {});

    // Notify portfolio owner via email (graceful failure—message is already persisted)
    const notification = await deliverNotificationAndRecord(savedContact);

    res.status(201).json({
      success: true,
      message: 'Thank you! Your message has been received and I will get back to you soon.',
      notificationSent: notification.sent,
    });
  } catch (error) {
    next(error);
  }
};

exports.getContacts = async (req, res, next) => {
  try {
    const statusFilter = String(req.query.status || 'ALL').trim().toUpperCase();
    const q = sanitizeText(req.query.q || '', 120);

    const { rows, counts } = await withSchemaRetry(async () => {
      const conditions = [];
      const params = [];

      if (VALID_STATUSES.includes(statusFilter)) {
        conditions.push('status = ?');
        params.push(statusFilter);
      }

      if (q) {
        const like = `%${q}%`;
        conditions.push('(name LIKE ? OR email LIKE ? OR COALESCE(subject, "") LIKE ? OR message LIKE ?)');
        params.push(like, like, like, like);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const [list] = await db.query(
        `SELECT * FROM contacts ${where} ORDER BY created_at DESC`,
        params
      );

      const [statRows] = await db.query(
        `SELECT status, COUNT(*) AS cnt FROM contacts GROUP BY status`
      );

      const summary = { total: 0, new: 0, read: 0, replied: 0, archived: 0, unread: 0 };
      statRows.forEach((r) => {
        const c = Number(r.cnt) || 0;
        summary.total += c;
        if (r.status === 'NEW') { summary.new = c; summary.unread = c; }
        else if (r.status === 'READ') summary.read = c;
        else if (r.status === 'REPLIED') summary.replied = c;
        else if (r.status === 'ARCHIVED') summary.archived = c;
      });

      return { rows: list, counts: summary };
    });

    res.json({
      success: true,
      data: rows.map(formatContact),
      counts,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateContactStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const nextStatus = String(req.body?.status || '').trim().toUpperCase();

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be one of NEW, READ, REPLIED, or ARCHIVED.',
      });
    }

    const isRead = nextStatus !== 'NEW';

    const updated = await withSchemaRetry(async () => {
      const [result] = await db.query(
        'UPDATE contacts SET status = ?, is_read = ? WHERE id = ?',
        [nextStatus, isRead, id]
      );
      if (result.affectedRows === 0) return null;
      const [rows] = await db.query('SELECT * FROM contacts WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    res.json({
      success: true,
      message: `Message marked as ${nextStatus}.`,
      data: formatContact(updated),
    });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }

    await withSchemaRetry(async () => {
      await db.query(
        `UPDATE contacts SET is_read = TRUE, status = CASE WHEN status = 'NEW' THEN 'READ' ELSE status END WHERE id = ?`,
        [id]
      );
    });
    res.json({ success: true, message: 'Marked as read' });
  } catch (error) {
    next(error);
  }
};

exports.retryNotification = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }

    const rows = await withSchemaRetry(async () => {
      const [found] = await db.query('SELECT * FROM contacts WHERE id = ? LIMIT 1', [id]);
      return found;
    });

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const notification = await deliverNotificationAndRecord(rows[0]);
    const [refreshedRows] = await db.query('SELECT * FROM contacts WHERE id = ? LIMIT 1', [id]);

    if (!notification.sent) {
      return res.status(502).json({
        success: false,
        message: notification.error || 'Email notification could not be sent.',
        data: formatContact(refreshedRows[0]),
      });
    }

    res.json({
      success: true,
      message: 'Notification email sent successfully.',
      data: formatContact(refreshedRows[0]),
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteContact = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }

    const result = await withSchemaRetry(async () => {
      const [del] = await db.query('DELETE FROM contacts WHERE id = ?', [id]);
      return del;
    });

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    res.json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.replyToContact = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const replyBody = sanitizeText(req.body?.message, 5000);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid message ID.' });
    }
    if (!replyBody) {
      return res.status(400).json({ success: false, message: 'Reply message is required.' });
    }

    const contacts = await withSchemaRetry(async () => {
      const [rows] = await db.query('SELECT * FROM contacts WHERE id = ? LIMIT 1', [id]);
      return rows;
    });

    if (contacts.length === 0) {
      return res.status(404).json({ success: false, message: 'Contact not found.' });
    }

    const contact = contacts[0];

    if (!isEmailConfigured()) {
      await db.query(
        `UPDATE contacts SET is_read = TRUE, status = 'REPLIED' WHERE id = ?`,
        [id]
      );
      return res.json({
        success: true,
        emailSent: false,
        message: 'Marked as replied. Email sending is not configured on the server (set RESEND_API_KEY, BREVO_API_KEY, or SMTP env vars).',
      });
    }

    try {
      const subject = `Re: ${contact.subject || 'Your message'}`;
      const htmlMessage = `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">
          <h2 style="margin: 0 0 12px; font-size: 18px;">Hello ${escapeHtml(contact.name)},</h2>
          <p style="line-height: 1.65; white-space: pre-wrap;">${escapeHtml(replyBody)}</p>
          <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;">
          <p style="color: #71717a; font-size: 12px; line-height: 1.5;">
            In reply to your message: "${escapeHtml(contact.message.slice(0, 140))}${contact.message.length > 140 ? '...' : ''}"
          </p>
        </div>
      `;

      const replyToAddress = process.env.CONTACT_NOTIFICATION_EMAIL || 'naniabdi2504@gmail.com';
      await sendEmail({
        to: contact.email,
        subject,
        text: replyBody,
        html: htmlMessage,
        replyTo: replyToAddress,
      });

      await db.query(
        `UPDATE contacts SET is_read = TRUE, status = 'REPLIED' WHERE id = ?`,
        [id]
      );

      res.json({
        success: true,
        emailSent: true,
        message: 'Reply sent successfully via email.',
      });
    } catch (emailError) {
      console.error('[Contact Reply] Email failed:', emailError.message);
      await db.query(
        `UPDATE contacts SET is_read = TRUE, status = CASE WHEN status = 'NEW' THEN 'READ' ELSE status END WHERE id = ?`,
        [id]
      );
      res.status(502).json({
        success: false,
        emailSent: false,
        message: `Email sending failed: ${emailError.message}`,
      });
    }
  } catch (error) {
    next(error);
  }
};
