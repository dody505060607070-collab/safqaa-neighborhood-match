import { expect, it } from 'vitest';
import regions from './saudi-locations.json';
it('covers all thirteen Saudi regions and cities beyond the original eight', () => {
  expect(Object.keys(regions)).toHaveLength(13);
  expect(regions.الرياض).toHaveProperty('الرياض');
  expect(regions.تبوك).toHaveProperty('تبوك');
  expect(regions.جازان).toHaveProperty('جازان');
  expect(Object.values(regions).reduce((n, cs) => n + Object.keys(cs).length, 0)).toBe(4365);
});