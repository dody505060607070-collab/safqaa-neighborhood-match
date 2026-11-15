// Pure helpers: read an office location out of a pasted Google Maps link or "lat, lng" text.
export type LatLng = { lat: number; lng: number };

const valid = (lat: number, lng: number): LatLng | null =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)
    ? { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
    : null;

const NUM = '(-?\\d{1,3}(?:\\.\\d+)?)';

/** Coordinates written in a Google Maps URL (pin first, then map centre) or as plain "lat, lng". */
export function parseMapsLink(input: string): LatLng | null {
  const text = (() => { try { return decodeURIComponent(input.trim()); } catch { return input.trim(); } })();
  if (!text) return null;
  const tries: RegExp[] = [
    new RegExp(`!3d${NUM}!4d${NUM}`),                                       // exact pin of a place
    new RegExp(`[?&](?:q|query|ll|center|destination|daddr|sll)=(?:loc:)?${NUM}\\s*,\\s*\\+?${NUM}`),
    new RegExp(`/search/${NUM},\\s*\\+?${NUM}`),
    new RegExp(`@${NUM},${NUM}`),                                           // map centre
    new RegExp(`^${NUM}\\s*[,،]\\s*${NUM}$`),                              // typed "24.7, 46.6"
  ];
  for (const re of tries) {
    const m = text.match(re);
    if (m) { const v = valid(Number(m[1]), Number(m[2])); if (v) return v; }
  }
  return null;
}

const GOOGLE_HOST = /^(?:maps\.app\.goo\.gl|goo\.gl|g\.co|(?:www\.|maps\.)?google\.[a-z.]{2,6})$/i;
/** Only Google Maps addresses may be opened by the server. */
export function isGoogleMapsUrl(url: string): boolean {
  try { const u = new URL(url); return u.protocol === 'https:' && GOOGLE_HOST.test(u.hostname); } catch { return false; }
}
/** Place name in a link like ?q=مكتب+الديار when it carries no coordinates. */
export function placeNameFromLink(url: string): string | null {
  try {
    const u = new URL(url);
    const q = u.searchParams.get('q') ?? u.searchParams.get('query');
    if (q) return q.replace(/\+/g, ' ').trim() || null;
    const m = u.pathname.match(/\/place\/([^/]+)/);
    return m?.[1] ? decodeURIComponent(m[1]).replace(/\+/g, ' ').trim() : null;
  } catch { return null; }
}
