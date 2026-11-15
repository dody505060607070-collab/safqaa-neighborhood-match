import { expect, it } from 'vitest';
import { splashDuration, SPLASH_FADE_MS, TAGLINE_TYPING } from './splash';

const TAGLINE = 'عقارك يبدأ بطلب';
it('gives the first opening a calmer, slower pace', () => {
  expect(splashDuration(false, false) + SPLASH_FADE_MS).toBe(6800);
});
it('keeps a shorter opening for returning visits', () => {
  expect(splashDuration(true, false) + SPLASH_FADE_MS).toBe(3200);
});
it('finishes typing the tagline before the opening leaves', () => {
  for (const [seen, k] of [[false, 'first'], [true, 'short']] as const) {
    const t = TAGLINE_TYPING[k];
    expect(t.start + t.step * TAGLINE.length).toBeLessThan(splashDuration(seen, false) - 600);
  }
});
it('does not delay reduced-motion users for the full sequence', () => {
  expect(splashDuration(false, true)).toBe(500);
  expect(splashDuration(true, true)).toBe(500);
});
