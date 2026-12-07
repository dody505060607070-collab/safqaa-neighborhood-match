import { useHydrated } from "@tanstack/react-router";
import { Capacitor } from '@capacitor/core';
import { CONSENT_KEY, setAnalyticsConsent } from './consent';

export const isIosPlatform = (platform: string | null | undefined) => platform === "ios";
export function useNativePlatform() {
  return useHydrated() && Capacitor.isNativePlatform();
}
export function externalNativeLink(href: string) {
  try {
    const url = new URL(href);
    return ['tel:', 'mailto:', 'geo:', 'maps:'].includes(url.protocol) || (url.protocol === 'https:' && (['wa.me', 'api.whatsapp.com', 'maps.apple.com', 'maps.google.com', 'openstreetmap.org', 'www.openstreetmap.org'].includes(url.hostname) || (['google.com', 'www.google.com'].includes(url.hostname) && url.pathname.startsWith('/maps'))));
  } catch { return false; }
}
/** Global native-only treatment; browser behavior remains unchanged. */
export function startNativePolish() {
  if (!Capacitor.isNativePlatform()) return () => {};
  document.documentElement.dataset['native'] = 'true';
  if (!localStorage.getItem(CONSENT_KEY)) setAnalyticsConsent(false);
  const open = (event: MouseEvent) => {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (!(anchor instanceof HTMLAnchorElement) || !externalNativeLink(anchor.href)) return;
    event.preventDefault(); event.stopPropagation();
    void import('@capacitor/app-launcher').then(({ AppLauncher }) => AppLauncher.openUrl({ url: anchor.href })).catch(() => window.open(anchor.href, '_system', 'noopener'));
  };
  document.addEventListener('click', open, true);
  return () => document.removeEventListener('click', open, true);
}

type NativeWindow = Window & { Capacitor?: { getPlatform?: () => string } };

/** Browser globals are read only after hydration, keeping SSR and the first client render identical. */
export function useHidePaidSubscriptions() {
  const hydrated = useHydrated();
  return hydrated && isIosPlatform((window as NativeWindow).Capacitor?.getPlatform?.());
}
