import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import { useT } from '@/lib/prefs';
import { cn } from '@/lib/utils';

/* Free OpenStreetMap map (no key, no billing). Place names are found with OpenStreetMap search, cached per device. */
type P = { region?: string | undefined; city?: string | undefined; district?: string | undefined };
const CACHE_KEY = 'safqa-place-v1';
const SAUDI: [number, number] = [23.9, 45.1];

function placeQuery(p: P): string {
  return [p.district ? `حي ${p.district}` : '', p.city ?? '', p.region && p.region !== p.city ? p.region : '', 'السعودية'].filter(Boolean).join('، ');
}
const zoomFor = (p: P) => (p.district ? 15 : p.city ? 12 : p.region ? 7 : 5);

async function findPlace(q: string): Promise<[number, number] | null> {
  let cache: Record<string, [number, number] | null> = {};
  try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { /* ignore */ }
  if (q in cache) return cache[q] ?? null;
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=sa&accept-language=ar&q=${encodeURIComponent(q)}`);
    const list = (await r.json()) as { lat: string; lon: string }[];
    const hit: [number, number] | null = list[0] ? [Number(list[0].lat), Number(list[0].lon)] : null;
    cache[q] = hit;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch { /* ignore */ }
    return hit;
  } catch { return null; }
}

/** Map that follows the chosen region → city → district, or shows an exact point with a pin. */
export function PlaceMap({ region, city, district, point, className }: P & { point?: { lat: number; lng: number } | undefined; className?: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<import('leaflet').Map | null>(null);
  const pin = useRef<import('leaflet').CircleMarker | null>(null);
  const [ready, setReady] = useState(false);
  const p = { region, city, district };
  const q = placeQuery(p);

  useEffect(() => {
    let alive = true;
    void import('leaflet').then((L) => {
      if (!alive || !box.current || map.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false, attributionControl: true }).setView(SAUDI, 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19, className: 'safqa-map-tiles' }).addTo(m);
      pin.current = L.circleMarker(SAUDI, { radius: 9, color: '#806326', weight: 3, fillColor: '#D7B784', fillOpacity: 0.95 });
      map.current = m; setReady(true);
    });
    return () => { alive = false; map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, mk = pin.current;
    if (!ready || !m || !mk) return;
    let alive = true;
    const show = (at: [number, number], z: number) => { if (!alive) return; m.setView(at, z); mk.setLatLng(at).addTo(m); };
    if (point) show([point.lat, point.lng], 16);
    else void findPlace(q).then((at) => { if (at) show(at, zoomFor(p)); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, q, point?.lat, point?.lng]);

  const label = point ? null : district ? `${t('حي')} ${district} · ${city}` : city ? (region ? `${city} · ${region}` : city) : region ?? t('المملكة العربية السعودية');
  return (
    <div className={cn('relative isolate overflow-hidden rounded-[26px] border border-gold/30', className)}>
      <div ref={box} className="h-64 w-full md:h-80" role="img" aria-label={t('خريطة الموقع')} />
      {label && <span data-user-content className="pointer-events-none absolute start-2 top-2 z-[500] inline-flex items-center gap-1 rounded-full bg-card/95 px-3 py-1 text-xs font-semibold shadow"><MapPin className="size-3.5 text-gold" />{label}</span>}
    </div>
  );
}

/** Link that opens a point on OpenStreetMap. */
export const openInMapsUrl = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
