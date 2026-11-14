import { expect, it } from 'vitest';
import { splashDuration, SPLASH_FADE_MS } from './splash';

it('finishes the first opening within the requested four to five seconds', () => {
  expect(splashDuration(false, false) + SPLASH_FADE_MS).toBe(4750);
});
it('uses a shorter opening for returning visits', () => {
  expect(splashDuration(true, false) + SPLASH_FADE_MS).toBe(1350);
});
it('does not delay reduced-motion users for the full sequence', () => {
  expect(splashDuration(false, true)).toBe(500);
  expect(splashDuration(true, true)).toBe(500);
});