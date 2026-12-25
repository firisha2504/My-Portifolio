const VISITOR_KEY = 'fs_visitor_id';

/**
 * Generates and persists an opaque random visitor ID for anonymous reaction toggling.
 * Contains zero personal data and is HMAC-hashed on the backend before storage.
 */
export function getVisitorId() {
  try {
    let existing = localStorage.getItem(VISITOR_KEY);
    if (existing && existing.length >= 16) return existing;

    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(VISITOR_KEY, generated);
    return generated;
  } catch {
    return '';
  }
}
