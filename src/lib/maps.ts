// Browser helpers for Google Maps (rendering only; geocoding goes through the server).
/* eslint-disable @typescript-eslint/no-explicit-any */
export const mapsBrowserKey = () => (import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'] as string | undefined) ?? '';
const trackingId = () => (import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID'] as string | undefined) ?? '';

/** Credential-bearing preview hostnames must not be sent to Google. */
export function mapsAllowedHere(): boolean {
  if (typeof window === 'undefined' || !mapsBrowserKey()) return false;
  return !/-devserver-/.test(window.location.hostname);
}
/** The free managed key is accepted by Google only on lovable.app / lovableproject.com addresses. */
export function managedKeyWorksHere(): boolean {
  if (!mapsAllowedHere()) return false;
  return /\.(lovable\.app|lovableproject\.com)$/.test(window.location.hostname);
}
/** Key-free Google map embed: works on any domain (custom domain, preview) and shows a pin for coordinates. */
export function keylessEmbedUrl(q: { lat: number; lng: number } | string, zoom: number, lang: string): string {
  const query = typeof q === 'string' ? encodeURIComponent(q) : `${q.lat},${q.lng}`;
  return `https://maps.google.com/maps?q=${query}&z=${zoom}&hl=${lang === 'en' ? 'en' : lang === 'ur' ? 'ur' : 'ar'}&output=embed`;
}
/** Link that opens a point in the Google Maps app/site. */
export const openInMapsUrl = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/** Text query used to place the map on a Saudi region, city or district. */
export function placeQuery(p: { region?: string | undefined; city?: string | undefined; district?: string | undefined }): string {
  const parts = [p.district ? `حي ${p.district}` : '', p.city ?? '', p.region && p.region !== p.city ? `منطقة ${p.region}` : '', 'المملكة العربية السعودية'].filter(Boolean);
  return parts.join('، ');
}
export function zoomFor(p: { region?: string | undefined; city?: string | undefined; district?: string | undefined }): number {
  return p.district ? 15 : p.city ? 12 : p.region ? 7 : 5;
}
export function embedUrl(p: { region?: string | undefined; city?: string | undefined; district?: string | undefined }, lang: string): string {
  const q = encodeURIComponent(placeQuery(p));
  return `https://www.google.com/maps/embed/v1/place?key=${mapsBrowserKey()}&q=${q}&zoom=${zoomFor(p)}&language=${lang === 'en' ? 'en' : lang === 'ur' ? 'ur' : 'ar'}&region=SA`;
}

let loader: Promise<any> | null = null;
/** Loads Maps JavaScript once, asynchronously, with the init callback. */
export function loadGoogleMaps(lang: string): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  const w = window as any;
  if (w.google?.maps?.Map) return Promise.resolve(w.google.maps);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    w.__safqaMapsReady = () => resolve(w.google.maps);
    w.gm_authFailure = () => { window.dispatchEvent(new Event('safqa-maps-auth-failed')); };
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${mapsBrowserKey()}&loading=async&callback=__safqaMapsReady&channel=${trackingId()}&language=${lang === 'en' ? 'en' : lang === 'ur' ? 'ur' : 'ar'}&region=SA`;
    s.async = true;
    s.onerror = () => { loader = null; reject(new Error('maps failed')); };
    document.head.appendChild(s);
  });
  return loader;
}
