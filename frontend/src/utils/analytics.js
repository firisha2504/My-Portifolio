import API from './api';

/**
 * Lightweight, privacy-conscious anonymous event tracking.
 * Never collects IPs, user-agents, or personal data, and never blocks UI interactions.
 */
export function trackEvent(eventType, targetId = null, targetLabel = null) {
  try {
    API.post('/analytics/track', {
      event_type: eventType,
      target_id: targetId ? String(targetId) : null,
      target_label: targetLabel ? String(targetLabel).slice(0, 160) : null,
    }).catch(() => {});
  } catch (_) {}
}
