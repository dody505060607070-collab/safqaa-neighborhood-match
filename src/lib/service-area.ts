// Where Safqa takes requests today: two service cities. Requests and office coverage
// store the service city name (e.g. "القصيم"), so matching stays a plain city compare.
import type { REGIONS as RegionsData } from './regions';

type Regions = typeof RegionsData;
export const SERVICE_CITIES = ["الرياض", "القصيم"] as const;
export type ServiceCity = typeof SERVICE_CITIES[number];
export const isServiceCity = (c: string | undefined): c is ServiceCity => !!c && (SERVICE_CITIES as readonly string[]).includes(c);

/** Approximate centres used before any pin is placed. */
export const SERVICE_CENTER: Record<ServiceCity, [number, number]> = { "الرياض": [24.7136, 46.6753], "القصيم": [26.3260, 43.9750] };

export type District = { name: string; town: string };
/**
 * Neighbourhoods of a service city only. Riyadh = the city of Riyadh; Qassim = every
 * town in the Qassim region (Buraidah, Unaizah, Ar Rass...). A name shared by two
 * towns gets the town in brackets so each choice stays unique.
 */
export function serviceDistricts(regions: Regions, city: string): District[] {
  if (!isServiceCity(city)) return [];
  const towns = city === "الرياض" ? { "الرياض": regions["الرياض"]?.["الرياض"] ?? [] } : regions["القصيم"] ?? {};
  const all = Object.entries(towns).flatMap(([town, ds]) => ds.map((name) => ({ name, town })));
  const count = new Map<string, number>();
  for (const d of all) count.set(d.name, (count.get(d.name) ?? 0) + 1);
  const seen = new Set<string>();
  return all.map((d) => (count.get(d.name)! > 1 && city === "القصيم" ? { ...d, name: `${d.name} (${d.town})` } : d))
    .filter((d) => (seen.has(d.name) ? false : (seen.add(d.name), true)));
}
