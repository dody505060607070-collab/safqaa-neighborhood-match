export const CONSENT_KEY = 'safqa-analytics-consent-v1';
export function analyticsAllowed(value: string | null) { return value === 'accepted'; }
export function hasAnalyticsConsent() {
  if (typeof window === 'undefined') return false;
  try { return analyticsAllowed(localStorage.getItem(CONSENT_KEY)); } catch { return false; }
}
export function setAnalyticsConsent(accepted: boolean) {
  localStorage.setItem(CONSENT_KEY, accepted ? 'accepted' : 'declined');
  window.dispatchEvent(new Event('safqa-consent'));
}