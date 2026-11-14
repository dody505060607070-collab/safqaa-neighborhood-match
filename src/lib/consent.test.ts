import { expect, it } from 'vitest';
import { analyticsAllowed } from './consent';
it('does not collect optional analytics before consent or after rejection', () => {
  expect(analyticsAllowed(null)).toBe(false); expect(analyticsAllowed('declined')).toBe(false); expect(analyticsAllowed('accepted')).toBe(true);
});