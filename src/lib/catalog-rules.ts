export interface CatalogOption {
  id: string; kind: 'type' | 'feature' | 'city' | 'district'; label_ar: string; label_en: string; label_ur: string; parent: string; active: boolean;
}
export function validateCatalogOption(input: CatalogOption): CatalogOption {
  if (!['type', 'feature', 'city', 'district'].includes(input.kind)) throw new Error('نوع الخيار غير صحيح');
  if (!/^[\p{L}\p{N}_: .-]{1,100}$/u.test(input.id)) throw new Error('معرّف الخيار غير صحيح');
  if (!input.label_ar.trim() || input.label_ar.length > 100 || input.label_en.length > 100 || input.label_ur.length > 100 || input.parent.length > 100) throw new Error('أدخل اسمًا صالحًا لا يتجاوز 100 حرف');
  if ((input.kind === 'city' || input.kind === 'district') && !input.parent.trim()) throw new Error('اختر المنطقة أو المدينة');
  return { ...input, label_ar: input.label_ar.trim(), label_en: input.label_en.trim(), label_ur: input.label_ur.trim() };
}
export function mergeOptions(defaults: CatalogOption[], overrides: CatalogOption[], kind: CatalogOption['kind'], includeInactive = false) {
  const rows = new Map(defaults.filter(x => x.kind === kind).map(x => [x.id, x]));
  for (const row of overrides) if (row.kind === kind) rows.set(row.id, row);
  return [...rows.values()].filter(x => includeInactive || x.active);
}