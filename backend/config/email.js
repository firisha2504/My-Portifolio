const nodemailer = require('nodemailer');
const axios = require('axios');
const { Resend } = require('resend');

const DEFAULT_NOTIFICATION_TO = 'naniabdi2504@gmail.com';
const DEFAULT_SITE_URL = 'https://firo.pro.et';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isRealValue(val, placeholders = []) {
  const s = String(val || '').trim();
  if (!s) return false;
  return !placeholders.some((p) => s.toLowerCase().includes(p.toLowerCase()));
}

function getResendConfig() {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!isRealValue(apiKey, ['your_', 'example', 'placeholder'])) return null;
  const from =
    String(process.env.EMAIL_FROM || '').trim() ||
    `${process.env.EMAIL_FROM_NAME || 'Firomsa Portfolio'} <onboarding@resend.dev>`;
  return { apiKey, from };
}

function getBrevoConfig() {
  const apiKey = String(process.env.BREVO_API_KEY || '').trim();
  if (!apiKey || !apiKey.startsWith('xkeysib-')) return null;
  const senderEmail = String(process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_USER || '').trim();
  if (!senderEmail) return null;
  const senderName = String(process.env.EMAIL_FROM_NAME || 'Firomsa Portfolio').trim();
  return { apiKey, senderEmail, senderName };
}

function getSmtpConfig() {
  const user = String(process.env.EMAIL_USER || '').trim();
  const pass = String(process.env.EMAIL_PASSWORD || '').trim();
  if (!isRealValue(user, ['your_', 'example']) || !isRealValue(pass, ['your_', 'example'])) {
    return null;
  }
  const host = String(process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== undefined
    ? process.env.SMTP_SECURE === 'true' || process.env.SMTP_SECURE === '1'
    : port === 465;
  const fromName = String(process.env.EMAIL_FROM_NAME || 'Firomsa Portfolio').trim();
  return { host, port, secure, user, pass, from: `"${fromName}" <${user}>` };
}

function getConfiguredProviders() {
  const providers = [];
  if (getResendConfig()) providers.push('resend');
  if (getBrevoConfig()) providers.push('brevo');
  if (getSmtpConfig()) providers.push('smtp');
  return providers;
}

function isEmailConfigured() {
  return getConfiguredProviders().length > 0;
}

async function sendViaResend({ to, subject, text, html, replyTo }) {
  const cfg = getResendConfig();
  const resend = new Resend(cfg.apiKey);
  const payload = {
    from: cfg.from,
    to: Array.isArray(to) ? to : [to],
    subject,
    text,
    html,
  };
  if (replyTo) payload.replyTo = replyTo;

  const { data, error } = await resend.emails.send(payload);
  if (error) {
    throw new Error(error.message || 'Resend API rejected email request');
  }
  return { provider: 'resend', messageId: data?.id || null };
}

async function sendViaBrevo({ to, subject, text, html, replyTo }) {
  const cfg = getBrevoConfig();
  const payload = {
    sender: { name: cfg.senderName, email: cfg.senderEmail },
    to: (Array.isArray(to) ? to : [to]).map((email) => ({ email })),
    subject,
    textContent: text,
    htmlContent: html,
  };
  if (replyTo) payload.replyTo = { email: replyTo };

  const response = await axios.post('https://api.brevo.com/v3/smtp/email', payload, {
    headers: {
      'api-key': cfg.apiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    timeout: 10000,
  });

  return { provider: 'brevo', messageId: response.data?.messageId || null };
}

async function sendViaSmtp({ to, subject, text, html, replyTo }) {
  const cfg = getSmtpConfig();
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  const mailOptions = {
    from: cfg.from,
    to,
    subject,
    text,
    html,
  };
  if (replyTo) mailOptions.replyTo = replyTo;

  const info = await transporter.sendMail(mailOptions);
  return { provider: 'smtp', messageId: info.messageId || null };
}

/**
 * Sends an email via the first succeeding configured provider (Resend → Brevo → SMTP).
 * Backwards compatible with legacy positional call: sendEmail(to, subject, text, html).
 */
const sendEmail = async (toOrOptions, subject, text, html, replyTo) => {
  const options =
    typeof toOrOptions === 'object' && toOrOptions !== null
      ? toOrOptions
      : { to: toOrOptions, subject, text, html, replyTo };

  const normalized = {
    to: options.to,
    subject: options.subject,
    text: options.text || '',
    html: options.html || `<p>${escapeHtml(options.text || '')}</p>`,
    replyTo: options.replyTo || undefined,
  };

  const providers = getConfiguredProviders();
  if (providers.length === 0) {
    const err = new Error('No email provider is configured. Set RESEND_API_KEY, BREVO_API_KEY, or SMTP credentials.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  const senders = {
    resend: sendViaResend,
    brevo: sendViaBrevo,
    smtp: sendViaSmtp,
  };

  const errors = [];
  for (const name of providers) {
    try {
      const result = await senders[name](normalized);
      console.log(`[Email] Sent via ${result.provider}, id: ${result.messageId || 'n/a'}`);
      return { success: true, ...result };
    } catch (err) {
      const reason = err?.response?.data?.message || err?.message || 'Unknown email error';
      console.error(`[Email] Provider "${name}" failed:`, reason);
      errors.push(`${name}: ${reason}`);
    }
  }

  throw new Error(`Email delivery failed (${errors.join(' | ')})`);
};

/**
 * Sends a structured contact notification to the portfolio owner.
 * Never sets the visitor's email as "from"—uses Reply-To instead.
 */
const sendContactNotificationEmail = async (contact) => {
  const notificationTo = String(process.env.CONTACT_NOTIFICATION_EMAIL || DEFAULT_NOTIFICATION_TO).trim();
  const configuredSiteUrl = String(process.env.PORTFOLIO_URL || '').trim();
  const siteBase = (configuredSiteUrl || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const adminUrl = `${siteBase}/dashboard/contacts`;

  const senderName = String(contact.name || contact.sender_name || 'Visitor').trim();
  const senderEmail = String(contact.email || contact.sender_email || '').trim();
  const msgSubject = String(contact.subject || 'General Inquiry').trim();
  const body = String(contact.message || '').trim();
  const submittedAt = contact.created_at
    ? new Date(contact.created_at).toUTCString()
    : new Date().toUTCString();

  const emailSubject = `New Portfolio Contact Message - ${senderName}`;

  const text = [
    `New contact message received on your portfolio.`,
    ``,
    `Sender Name: ${senderName}`,
    `Sender Email: ${senderEmail}`,
    `Subject: ${msgSubject}`,
    `Submitted At: ${submittedAt}`,
    ``,
    `Message:`,
    body,
    ``,
    `Open Admin Dashboard: ${adminUrl}`,
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #0f172a; color: #f8fafc; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b;">
      <div style="padding: 20px 24px; background: #09090b; border-bottom: 1px solid #27272a;">
        <h2 style="margin: 0; font-size: 18px; color: #fafafa;">New Portfolio Contact Message</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #a1a1aa;">Submitted via ${escapeHtml(siteBase)}</p>
      </div>
      <div style="padding: 22px 24px;">
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #94a3b8; width: 120px;">Sender Name</td>
            <td style="padding: 6px 0; color: #f8fafc; font-weight: 600;">${escapeHtml(senderName)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8;">Sender Email</td>
            <td style="padding: 6px 0;"><a href="mailto:${escapeHtml(senderEmail)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(senderEmail)}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8;">Subject</td>
            <td style="padding: 6px 0; color: #f8fafc;">${escapeHtml(msgSubject)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8;">Submitted</td>
            <td style="padding: 6px 0; color: #cbd5e1;">${escapeHtml(submittedAt)}</td>
          </tr>
        </table>
        <div style="padding: 16px; border-radius: 8px; background: #1e293b; border: 1px solid #334155; margin-bottom: 20px;">
          <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 8px;">Message</div>
          <div style="font-size: 14px; line-height: 1.65; color: #f1f5f9; white-space: pre-wrap;">${escapeHtml(body)}</div>
        </div>
        <a href="${escapeHtml(adminUrl)}" style="display: inline-block; padding: 10px 18px; border-radius: 8px; background: #fafafa; color: #09090b; text-decoration: none; font-size: 13px; font-weight: 600;">
          Open Admin Dashboard →
        </a>
      </div>
    </div>
  `;

  return sendEmail({
    to: notificationTo,
    subject: emailSubject,
    text,
    html,
    replyTo: senderEmail || undefined,
  });
};

module.exports = {
  sendEmail,
  sendContactNotificationEmail,
  getConfiguredProviders,
  isEmailConfigured,
  escapeHtml,
};
