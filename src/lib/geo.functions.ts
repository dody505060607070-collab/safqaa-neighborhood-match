import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { isGoogleMapsUrl, parseMapsLink, placeNameFromLink } from '@/lib/maps-link';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_maps';
const cache = new Map<string, { lat: number; lng: number } | null>();

/** Signed-in users only: finds the centre of a Saudi place name (city / district) to move the map there. */
export const geocodePlace = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((x: { query: string }) => {
    const q = typeof x?.query === 'string' ? x.query.trim() : '';
    if (q.length < 2 || q.length > 160 || !/^[\p{L}\p{M}\s،,.\-'()0-9]+$/u.test(q)) throw new Error('اسم مكان غير صالح');
    return { query: q };
  })
  .handler(async ({ data }) => ({ location: await geocode(data.query) }));

async function geocode(query: string): Promise<{ lat: number; lng: number } | null> {
  const data = { query };
  {
    if (cache.has(data.query)) return cache.get(data.query) ?? null;
    const LOVABLE_API_KEY = process.env['LOVABLE_API_KEY'];
    const GOOGLE_MAPS_API_KEY = process.env['GOOGLE_MAPS_API_KEY'];
    if (!LOVABLE_API_KEY || !GOOGLE_MAPS_API_KEY) throw new Error('الخريطة غير مفعّلة بعد');
    const res = await fetch(`${GATEWAY_URL}/maps/api/geocode/json?address=${encodeURIComponent(data.query)}&components=country:SA&language=ar`, {
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, 'X-Connection-Api-Key': GOOGLE_MAPS_API_KEY },
    });
    if (res.status === 403) {
      const body = await res.text();
      console.error('Geocoding denied [403]:', body);
      throw new Error('رفضت خرائط Google الطلب (403). تحقق من صلاحيات مفتاح الخرائط.');
    }
    if (!res.ok) {
      const body = await res.text();
      console.error(`Geocoding failed [${res.status}]: ${body}`);
      throw new Error(`تعذّر تحديد المكان [${res.status}]`);
    }
    const json = (await res.json()) as { status?: string; results?: { geometry?: { location?: { lat: number; lng: number } } }[] };
    const loc = json.results?.[0]?.geometry?.location;
    const value = loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng) ? { lat: loc.lat, lng: loc.lng } : null;
    if (json.status === 'OK' || json.status === 'ZERO_RESULTS') cache.set(data.query, value);
    return value;
  }
}

/** Signed-in users only: opens a pasted Google Maps link (incl. short maps.app.goo.gl links) and returns its pin. */
export const resolveMapsLink = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((x: { url: string }) => {
    const url = typeof x?.url === 'string' ? x.url.trim() : '';
    if (url.length > 600 || !isGoogleMapsUrl(url)) throw new Error('الصق رابطًا من خرائط Google');
    return { url };
  })
  .handler(async ({ data }) => {
    let url = data.url;
    for (let hop = 0; hop < 5; hop++) {
      const direct = parseMapsLink(url);
      if (direct) return { location: direct };
      const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) SafqaBot', 'Accept-Language': 'ar,en' } });
      const next = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && next) {
        const abs = new URL(next, url).toString();
        if (!isGoogleMapsUrl(abs)) break;
        url = abs; continue;
      }
      if (res.ok) {
        const html = (await res.text()).slice(0, 400_000);
        const inPage = html.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/) ?? html.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+),\d/);
        const v = inPage ? parseMapsLink(`!3d${inPage[1]}!4d${inPage[2]}`) : null;
        if (v) return { location: v };
      }
      break;
    }
    const name = placeNameFromLink(url);
    if (name && name.length >= 2 && name.length <= 160) {
      const loc = await geocode(name).catch(() => null);
      if (loc) return { location: { lat: Number(loc.lat.toFixed(6)), lng: Number(loc.lng.toFixed(6)) } };
    }
    return { location: null };
  });
