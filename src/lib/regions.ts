// Saudi regions → cities → districts. Kept out of data.ts so only the screens
// that pick a location download this large list.
import SAUDI_LOCATIONS from './saudi-locations.json';
import type { CatalogOption } from './catalog-rules';
import { useApp } from './store';

export const REGIONS: Record<string, Record<string, string[]>> = SAUDI_LOCATIONS;

let cacheKey: CatalogOption[] | undefined;
let cacheValue: typeof REGIONS = REGIONS;
/** Built-in locations plus admin-added/disabled cities and districts. */
export function regionsWith(catalogOptions: CatalogOption[]): typeof REGIONS {
  if (catalogOptions === cacheKey) return cacheValue;
  const places = catalogOptions.filter(o => o.kind === 'city' || o.kind === 'district');
  let regions = REGIONS;
  if (places.length) {
    regions = Object.fromEntries(Object.entries(REGIONS).map(([r, cs]) => [r, Object.fromEntries(Object.entries(cs).map(([c, ds]) => [c, [...ds]]))])) as typeof REGIONS;
    for (const o of places) {
      if (o.kind === 'city') {
        const cities = regions[o.parent] ?? {};
        regions[o.parent] = cities;
        if (o.active) cities[o.label_ar] ??= []; else delete cities[o.label_ar];
      }
      if (o.kind === 'district') {
        const region = Object.values(regions).find(cs => o.parent in cs);
        const ds = region?.[o.parent];
        if (ds && o.active && !ds.includes(o.label_ar)) ds.push(o.label_ar);
        if (region && ds && !o.active) region[o.parent] = ds.filter(d => d !== o.label_ar);
      }
    }
  }
  cacheKey = catalogOptions; cacheValue = regions;
  return regions;
}
export function useRegions() {
  const { catalogOptions = [] } = useApp();
  return regionsWith(catalogOptions);
}
