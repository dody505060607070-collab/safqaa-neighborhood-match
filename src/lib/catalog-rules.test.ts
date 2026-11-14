import { describe, expect, it } from 'vitest';
import { mergeOptions, validateCatalogOption, type CatalogOption } from './catalog-rules';
const villa: CatalogOption = { id: 'villa', kind: 'type', label_ar: 'فيلا', label_en: 'Villa', label_ur: 'ولا', parent: '', active: true };
describe('administrator request options', () => {
  it('deactivates villa for new choices while retaining its historic identity', () => {
    const overrides = [{ ...villa, active: false }];
    expect(mergeOptions([villa], overrides, 'type')).toEqual([]);
    expect(mergeOptions([villa], overrides, 'type', true)[0]?.id).toBe('villa');
  });
  it('allows a new type without replacing existing types', () => {
    const chalet = { ...villa, id: 'chalet', label_ar: 'شاليه' };
    expect(mergeOptions([villa], [validateCatalogOption(chalet)], 'type').map(x => x.id)).toEqual(['villa', 'chalet']);
  });
  it('requires a region for a new city', () => {
    expect(() => validateCatalogOption({ ...villa, kind: 'city', id: 'riyadh', parent: '' })).toThrow();
  });
});