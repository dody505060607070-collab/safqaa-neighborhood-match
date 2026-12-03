import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { SERVICE_CENTER, isServiceCity } from "@/lib/service-area";
import { useT } from "@/lib/prefs";

/* Free OpenStreetMap search, cached per device and spaced ≥1s apart (its usage rule). */
const CACHE_KEY = "safqa-geo-v2";
type LatLng = [number, number];
type Shape = { type: "Polygon" | "MultiPolygon"; coordinates: unknown };
type Hit = { at: LatLng; shape?: Shape } | null;
type Raw = { lat: string; lon: string; class?: string; geojson?: { type: string; coordinates: unknown } };
const readCache = (): Record<string, Hit> => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; } };
const writeCache = (key: string, hit: Hit) => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [key]: hit })); } catch { /* Full storage: skip caching. */ } };
const isArea = (r: Raw) => r.geojson?.type === "Polygon" || r.geojson?.type === "MultiPolygon";
const isPlace = (r: Raw) => r.class === "place" || r.class === "boundary";
let queue: Promise<unknown> = Promise.resolve();

/** Finds a place and, when OpenStreetMap has it, the neighbourhood's real outline. */
function locate(q: string, near?: LatLng | null, outline = false): Promise<Hit> {
  const key = `${outline ? "a" : "p"}:${q}${near ? `@${near[0].toFixed(2)},${near[1].toFixed(2)}` : ""}`;
  const cache = readCache();
  if (key in cache) return Promise.resolve(cache[key] ?? null);
  // Near a town: search only inside a small box around it, so same-name places elsewhere are ignored.
  const box = near ? `&bounded=1&viewbox=${near[1] - 0.25},${near[0] + 0.25},${near[1] + 0.25},${near[0] - 0.25}` : "";
  const extra = outline ? "&limit=5&polygon_geojson=1&polygon_threshold=0.0003" : "&limit=1";
  const run = queue.then(async () => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=sa&accept-language=ar${extra}${box}&q=${encodeURIComponent(q)}`);
      const list = (await r.json()) as Raw[];
      const best = list.find((x) => isArea(x) && isPlace(x)) ?? list.find(isPlace) ?? list[0];
      const hit: Hit = best ? { at: [Number(best.lat), Number(best.lon)], ...(isArea(best) ? { shape: best.geojson as Shape } : {}) } : null;
      writeCache(key, hit);
      return hit;
    } catch { return null; } finally { await new Promise((res) => setTimeout(res, 1100)); }
  });
  queue = run;
  return run;
}

/** City map: every chosen neighbourhood is outlined (its real boundary, or an approximate ring). */
export function PinsMap({ city, town: focusTown, pins, className }: { city?: string | undefined; town?: string | undefined; pins: { label: string; name: string; town: string }[]; className?: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<import("leaflet").Map | null>(null);
  const layer = useRef<import("leaflet").LayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    void import("leaflet").then((L) => {
      if (!alive || !box.current || map.current) return;
      const m = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([24.7136, 46.6753], 10);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 18, className: "safqa-map-tiles" }).addTo(m);
      map.current = m; layer.current = L.layerGroup().addTo(m); setReady(true);
    });
    return () => { alive = false; map.current?.remove(); map.current = null; layer.current = null; };
  }, []);

  const key = `${city}|${focusTown}|${pins.map((p) => p.label).join("|")}`;
  useEffect(() => {
    if (!ready || !map.current || !layer.current) return;
    let alive = true;
    const m = map.current, group = layer.current;
    void import("leaflet").then(async (L) => {
      // The route can change while Leaflet loads; never move a map already unmounted.
      if (!alive) return;
      const center = isServiceCity(city) ? SERVICE_CENTER[city] : null;
      group.clearLayers(); setMissing([]);
      if (!pins.length) {
        if (focusTown && focusTown !== city) { const at = (await locate(`${focusTown}، السعودية`))?.at; if (alive && at) { m.setView(at, 12); return; } }
        if (center) m.setView(center, 10);
        return;
      }
      const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#D7B784";
      const style = { color: gold, weight: 2.5, fillColor: gold, fillOpacity: 0.16 };
      let bounds: import("leaflet").LatLngBounds | null = null;
      const miss: string[] = [];
      for (const p of pins) {
        const townAt = (await locate(`${p.town}، السعودية`))?.at ?? null;
        if (!alive) return;
        const hit = (await locate(`حي ${p.name}`, townAt, true)) ?? (await locate(p.name, townAt, true));
        if (!alive) return;
        if (!hit) { miss.push(p.label); continue; }
        const area = hit.shape
          ? L.geoJSON(hit.shape as never, { style: () => style })
          : L.circle(hit.at, { ...style, radius: 900, dashArray: "6 6" });
        area.bindTooltip(t(p.label), { permanent: true, direction: "center", className: "safqa-pin-label" }).addTo(group);
        const b = area.getBounds();
        bounds = bounds ? bounds.extend(b) : L.latLngBounds(b.getSouthWest(), b.getNorthEast());
        m.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
      setMissing(miss);
      if (!bounds && center) m.setView(center, 10);
    });
    return () => { alive = false; };
  }, [ready, key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={className}>
      <div ref={box} className="safqa-pins-map h-52 w-full overflow-hidden rounded-[22px] border border-gold/30" role="img" aria-label={t("خريطة الأحياء المختارة")} />
      {missing.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{t("لم نجد على الخريطة:")} {missing.map((m) => t(m)).join("، ")}</p>}
    </div>
  );
}
