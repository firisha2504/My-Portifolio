import React, { useState, useEffect, useCallback } from 'react';
import API from '../utils/api';
import Modal from './Modal';
import './AdminContactsManager.css';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'NEW', label: 'New' },
  { key: 'READ', label: 'Read' },
  { key: 'REPLIED', label: 'Replied' },
  { key: 'ARCHIVED', label: 'Archived' },
];

const STATUS_LABEL = {
  NEW: 'New',
  READ: 'Read',
  REPLIED: 'Replied',
  ARCHIVED: 'Archived',
};

const NOTIF_META = {
  SENT: { label: 'Email sent', tone: 'sent' },
  FAILED: { label: 'Email failed', tone: 'failed' },
  SKIPPED: { label: 'Email not configured', tone: 'skipped' },
  PENDING: { label: 'Pending', tone: 'pending' },
};

function formatDateTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const AdminContactsManager = ({ onUnreadChange }) => {
  const [contacts, setContacts] = useState([]);
  const [counts, setCounts] = useState({ total: 0, new: 0, read: 0, replied: 0, archived: 0, unread: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [replyModal, setReplyModal] = useState({ isOpen: false, contact: null, message: '' });
  const [replySending, setReplySending] = useState(false);
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '', onConfirm: null });

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (search.trim()) params.q = search.trim();

      const { data } = await API.get('/contacts', { params });
      const list = data.data || [];
      setContacts(list);

      const nextCounts = data.counts || {
        total: list.length,
        new: list.filter((m) => m.status === 'NEW').length,
        read: list.filter((m) => m.status === 'READ').length,
        replied: list.filter((m) => m.status === 'REPLIED').length,
        archived: list.filter((m) => m.status === 'ARCHIVED').length,
        unread: list.filter((m) => m.status === 'NEW').length,
      };
      setCounts(nextCounts);
      if (onUnreadChange) onUnreadChange(nextCounts.unread);

      setSelected((prev) => {
        if (!prev) return null;
        return list.find((item) => item.id === prev.id) || null;
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load contact messages.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, onUnreadChange]);

  useEffect(() => {
    const timer = setTimeout(fetchContacts, 180);
    return () => clearTimeout(timer);
  }, [fetchContacts]);

  const updateStatus = async (item, nextStatus) => {
    setActionBusyId(item.id);
    try {
      const { data } = await API.patch(`/contacts/${item.id}/status`, { status: nextStatus });
      if (data?.data && selected?.id === item.id) {
        setSelected(data.data);
      }
      await fetchContacts();
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Status Update Failed',
        message: err.response?.data?.message || 'Could not update message status.',
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenMessage = async (item) => {
    setSelected(item);
    if (item.status === 'NEW') {
      await updateStatus(item, 'READ');
    }
  };

  const handleRetryNotification = async (item) => {
    setActionBusyId(item.id);
    try {
      const { data } = await API.post(`/contacts/${item.id}/retry-notification`);
      setModal({
        isOpen: true,
        type: 'success',
        title: 'Notification Sent',
        message: data?.message || 'Notification email delivered successfully.',
      });
      await fetchContacts();
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Notification Failed',
        message: err.response?.data?.message || 'Could not resend notification email.',
      });
      await fetchContacts();
    } finally {
      setActionBusyId(null);
    }
  };

  const openReply = (contact) => {
    setReplyModal({
      isOpen: true,
      contact,
      message: `Hi ${contact.sender_name || contact.name},\n\nThank you for reaching out!\n\n`,
    });
  };

  const sendReply = async () => {
    if (!replyModal.message.trim()) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Empty Message',
        message: 'Please write a reply message before sending.',
      });
      return;
    }

    setReplySending(true);
    try {
      const { data } = await API.post(`/contacts/${replyModal.contact.id}/reply`, {
        message: replyModal.message,
      });
      setModal({
        isOpen: true,
        type: 'success',
        title: data?.emailSent ? 'Reply Sent!' : 'Marked as Replied',
        message: data?.message || `Reply processed for ${replyModal.contact.email}.`,
      });
      setReplyModal({ isOpen: false, contact: null, message: '' });
      await fetchContacts();
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        title: 'Failed to Send',
        message: err.response?.data?.message || 'Failed to send reply. Please check your email configuration.',
      });
    } finally {
      setReplySending(false);
    }
  };

  const handleDelete = (item) => {
    setModal({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Message',
      message: `Permanently delete the message from "${item.sender_name || item.name}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await API.delete(`/contacts/${item.id}`);
          if (selected?.id === item.id) setSelected(null);
          setModal({
            isOpen: true,
            type: 'success',
            title: 'Deleted',
            message: 'Message deleted successfully.',
          });
          await fetchContacts();
        } catch (err) {
          setModal({
            isOpen: true,
            type: 'error',
            title: 'Delete Failed',
            message: err.response?.data?.message || 'Failed to delete message.',
          });
        }
      },
    });
  };

  return (
    <div className="acm-root">
      <div className="dashboard-header">
        <h1>Contact Messages</h1>
        <p>Manage visitor inquiries stored in MySQL, track email notifications, and reply directly.</p>
      </div>

      {/* Live Metrics Strip */}
      <div className="adm-metrics-row">
        <div className="adm-metric-card">
          <span className="adm-metric-label">Total Messages</span>
          <strong className="adm-metric-value">{counts.total}</strong>
          <small className="adm-metric-sub">All saved inquiries</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Unread (New)</span>
          <strong className="adm-metric-value">{counts.new}</strong>
          <small className="adm-metric-sub">Awaiting review</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Read</span>
          <strong className="adm-metric-value">{counts.read}</strong>
          <small className="adm-metric-sub">Reviewed inbox</small>
        </div>
        <div className="adm-metric-card">
          <span className="adm-metric-label">Replied</span>
          <strong className="adm-metric-value">{counts.replied}</strong>
          <small className="adm-metric-sub">{counts.archived} archived</small>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="acm-toolbar">
        <div className="acm-search-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by sender, email, subject, or message..."
            aria-label="Search contact messages"
          />
        </div>

        <div className="acm-tabs" role="tablist" aria-label="Filter messages by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.key}
              className={`acm-tab ${statusFilter === tab.key ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
              {tab.key === 'NEW' && counts.new > 0 ? ` (${counts.new})` : ''}
            </button>
          ))}
        </div>

        <button type="button" className="btn-secondary acm-refresh-btn" onClick={fetchContacts}>
          Refresh
        </button>
      </div>

      {error && (
        <div className="error" role="alert">{error}</div>
      )}

      {loading ? (
        <p className="adm-muted">Loading messages...</p>
      ) : contacts.length === 0 ? (
        <div className="acm-empty">
          <p>
            {search.trim() || statusFilter !== 'ALL'
              ? 'No messages match the current search or status filter.'
              : 'No contact messages received yet.'}
          </p>
        </div>
      ) : (
        <div className="acm-layout">
          {/* Inbox List */}
          <div className="acm-list">
            {contacts.map((item) => {
              const notif = NOTIF_META[item.notification_status] || NOTIF_META.PENDING;
              const isSelected = selected?.id === item.id;
              return (
                <article
                  key={item.id}
                  className={`acm-item ${item.status === 'NEW' ? 'is-new' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleOpenMessage(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenMessage(item);
                    }
                  }}
                >
                  <div className="acm-item-top">
                    <div className="acm-item-sender">
                      <strong>{item.sender_name || item.name}</strong>
                      <span className={`acm-status-pill st-${item.status.toLowerCase()}`}>
                        {STATUS_LABEL[item.status] || item.status}
                      </span>
                    </div>
                    <span className="acm-item-date">{formatDateTime(item.created_at)}</span>
                  </div>

                  <div className="acm-item-email">{item.sender_email || item.email}</div>

                  {item.subject && (
                    <div className="acm-item-subject">{item.subject}</div>
                  )}

                  <p className="acm-item-snippet">
                    {item.message}
                  </p>

                  <div className="acm-item-foot">
                    <span className={`acm-notif-pill nf-${notif.tone}`}>
                      {notif.label}
                    </span>
                    <span className="acm-open-hint">Open →</span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Selected Message Detail Pane */}
          <aside className="acm-detail-card">
            {!selected ? (
              <div className="acm-detail-empty">
                <p>Select a message from the inbox to read full details, update its status, or reply.</p>
              </div>
            ) : (
              <>
                <div className="acm-detail-head">
                  <div>
                    <div className="acm-detail-badges">
                      <span className={`acm-status-pill st-${selected.status.toLowerCase()}`}>
                        {STATUS_LABEL[selected.status] || selected.status}
                      </span>
                      <span className={`acm-notif-pill nf-${(NOTIF_META[selected.notification_status] || NOTIF_META.PENDING).tone}`}>
                        {(NOTIF_META[selected.notification_status] || NOTIF_META.PENDING).label}
                      </span>
                    </div>
                    <h2>{selected.subject || 'General Inquiry'}</h2>
                    <p className="acm-detail-sender">
                      <strong>{selected.sender_name || selected.name}</strong>
                      {' · '}
                      <a href={`mailto:${selected.sender_email || selected.email}`}>
                        {selected.sender_email || selected.email}
                      </a>
                    </p>
                    <small className="acm-detail-time">
                      Submitted {formatDateTime(selected.created_at)}
                      {selected.notification_sent_at
                        ? ` · Notified ${formatDateTime(selected.notification_sent_at)}`
                        : ''}
                    </small>
                  </div>
                </div>

                {selected.notification_error && selected.notification_status !== 'SENT' && (
                  <div className="acm-notif-error" role="status">
                    <strong>Notification log:</strong> {selected.notification_error}
                  </div>
                )}

                <div className="acm-detail-body">
                  {selected.message}
                </div>

                <div className="acm-detail-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => openReply(selected)}
                    disabled={actionBusyId === selected.id}
                  >
                    Reply via Email
                  </button>

                  {selected.status !== 'REPLIED' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => updateStatus(selected, 'REPLIED')}
                      disabled={actionBusyId === selected.id}
                    >
                      Mark Replied
                    </button>
                  )}

                  {selected.status === 'NEW' ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => updateStatus(selected, 'READ')}
                      disabled={actionBusyId === selected.id}
                    >
                      Mark Read
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => updateStatus(selected, 'NEW')}
                      disabled={actionBusyId === selected.id}
                    >
                      Mark Unread
                    </button>
                  )}

                  {selected.notification_status !== 'SENT' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleRetryNotification(selected)}
                      disabled={actionBusyId === selected.id}
                    >
                      Retry Notification
                    </button>
                  )}

                  {selected.status !== 'ARCHIVED' ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => updateStatus(selected, 'ARCHIVED')}
                      disabled={actionBusyId === selected.id}
                    >
                      Archive
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => updateStatus(selected, 'READ')}
                      disabled={actionBusyId === selected.id}
                    >
                      Unarchive
                    </button>
                  )}

                  <button
                    type="button"
                    className="acm-delete-btn"
                    onClick={() => handleDelete(selected)}
                    disabled={actionBusyId === selected.id}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Reply Modal */}
      {replyModal.isOpen && (
        <div
          className="modal-overlay"
          onClick={() => setReplyModal({ isOpen: false, contact: null, message: '' })}
        >
          <div className="modal-content acm-reply-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Reply to {replyModal.contact?.sender_name || replyModal.contact?.name}</h2>
            <p className="adm-muted">To: {replyModal.contact?.sender_email || replyModal.contact?.email}</p>
            <textarea
              value={replyModal.message}
              onChange={(e) => setReplyModal({ ...replyModal, message: e.target.value })}
              placeholder="Write your reply..."
              rows="8"
            />
            <div className="acm-reply-actions">
              <button
                type="button"
                onClick={sendReply}
                disabled={replySending}
                className="btn-primary"
              >
                {replySending ? 'Sending...' : 'Send Reply'}
              </button>
              <button
                type="button"
                onClick={() => setReplyModal({ isOpen: false, contact: null, message: '' })}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onConfirm={modal.onConfirm}
        confirmText={modal.type === 'confirm' ? 'Delete' : 'OK'}
      />
    </div>
  );
};

export default AdminContactsManager;
