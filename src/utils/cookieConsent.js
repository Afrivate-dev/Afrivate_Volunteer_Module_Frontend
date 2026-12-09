/**
 * Cookie consent storage.
 * Essential cookies stay on. Analytics and preferences stay off until the person opts in.
 */
const CONSENT_KEY = 'afrivate_cookie_consent';

export function getConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      necessary: true,
      analytics: parsed.analytics === true,
      preferences: parsed.preferences === true,
      timestamp: parsed.timestamp || null,
    };
  } catch {
    return null;
  }
}

export function saveConsent(choices) {
  const data = {
    necessary: true,
    analytics: choices.analytics === true,
    preferences: choices.preferences === true,
    timestamp: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  return data;
}

export function hasConsent() {
  return getConsent() !== null;
}
