import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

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
  .handler(async ({ data }) => {
    if (cache.has(data.query)) return { location: cache.get(data.query) ?? null };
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
    return { location: value };
  });
