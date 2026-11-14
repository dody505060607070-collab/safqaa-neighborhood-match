/** Sandboxed, read-only rendering with fixtures. Never grants a real session. */
export function isDesignPreview() {
  if (typeof window === 'undefined') return false;
  return window.parent !== window && new URLSearchParams(window.location.search).get('designPreview') === '1';
}