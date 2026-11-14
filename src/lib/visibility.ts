/** Background refreshes pause while the tab/app is hidden to save battery, data and CPU. */
export const pageHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden';
/** Runs fn on an interval only while visible, and once right away when the page becomes visible again. */
export function visibleInterval(fn: () => void, ms: number) {
  const timer = setInterval(() => { if (!pageHidden()) fn(); }, ms);
  const onShow = () => { if (!pageHidden()) fn(); };
  document.addEventListener('visibilitychange', onShow);
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onShow); };
}
