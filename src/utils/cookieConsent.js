/**
 * Cookie consent storage and helpers.
 * Consent is saved in localStorage for persistence.
 */
const CONSENT_KEY = 'afrivate_cookie_consent';

const DEFAULT_CONSENT = {
  analytics: false,
  necessary: true,
  preferences: false,
  timestamp: null,
};

export function getConsent() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_CONSENT,
      ...parsed,
      necessary: true,
      analytics: Boolean(parsed.analytics),
      preferences: Boolean(parsed.preferences),
    };
  } catch {
    return null;
  }
}

export function saveConsent(choices) {
  const data = {
    necessary: true,
    analytics: Boolean(choices?.analytics),
    preferences: Boolean(choices?.preferences),
    timestamp: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  return data;
}

export function hasConsent() {
  return getConsent() !== null;
}
