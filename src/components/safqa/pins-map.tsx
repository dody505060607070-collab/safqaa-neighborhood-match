import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { SERVICE_CENTER, isServiceCity } from "@/lib/service-area";
import { useT } from "@/lib/prefs";

/* Free OpenStreetMap search, cached per device and spaced ≥1s apart (its usage rule). */
const CACHE_KEY = "safqa-geo-v1";
type LatLng = [number, number];
const readCache = (): Record<string, LatLng | null> => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; } };
let queue: Promise<unknown> = Promise.resolve();
function geocode(q: string, near?: LatLng | null): Promise<LatLng | null> {
  const key = near ? `${q}@${near[0].toFixed(2)},${near[1].toFixed(2)}` : q;
  const cache = readCache();
  if (key in cache) return Promise.resolve(cache[key] ?? null);
  // Near a town: search only inside a small box around it, so same-name places elsewhere are ignored.
  const box = near ? `&bounded=1&viewbox=${near[1] - 0.25},${near[0] + 0.25},${near[1] + 0.25},${near[0] - 0.25}` : "";
  const run = queue.then(async () => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=sa&accept-language=ar${box}&q=${encodeURIComponent(q)}`);
      const j = (await r.json()) as { lat: string; lon: string }[];
      const hit: LatLng | null = j[0] ? [Number(j[0].lat), Number(j[0].lon)] : null;
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ...readCache(), [key]: hit }));
      return hit;
    } catch { return null; } finally { await new Promise((res) => setTimeout(res, 1100)); }
  });
  queue = run;
  return run;
}

/** City map with one gold pin per selected neighbourhood, all visible together. */
export function PinsMap({ city, pins, className }: { city?: string | undefined; pins: { label: string; name: string; town: string }[]; className?: string }) {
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
    return () => { alive = false; map.current?.remove(); map.current = null; };
  }, []);

  const key = `${city}|${pins.map((p) => p.label).join("|")}`;
  useEffect(() => {
    if (!ready || !map.current || !layer.current) return;
    let alive = true;
    const m = map.current, group = layer.current;
    void import("leaflet").then(async (L) => {
      const center = isServiceCity(city) ? SERVICE_CENTER[city] : null;
      if (!pins.length) { group.clearLayers(); if (center) m.setView(center, 10); return; }
      const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#D7B784";
      const found: LatLng[] = []; const miss: string[] = [];
      group.clearLayers();
      for (const p of pins) {
        const town = await geocode(`${p.town}، السعودية`);
        if (!alive) return;
        const at = await geocode(`حي ${p.name}`, town) ?? await geocode(p.name, town);
        if (!alive) return;
        if (!at) { miss.push(p.label); continue; }
        found.push(at);
        L.circleMarker(at, { radius: 9, color: gold, weight: 2, fillColor: gold, fillOpacity: 0.85 }).bindTooltip(t(p.label), { permanent: true, direction: "top", offset: [0, -8], className: "safqa-pin-label" }).addTo(group);
        if (found.length === 1) m.setView(at, 13); else m.fitBounds(L.latLngBounds(found), { padding: [70, 70], maxZoom: 14 });
      }
      setMissing(miss);
      if (!found.length && center) m.setView(center, 10);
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
