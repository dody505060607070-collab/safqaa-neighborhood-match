import { expect, it } from 'vitest';
import { changedOnly, getState, setState, subscribe } from './store';
import { translate } from './prefs';

it('ignores background refreshes that bring identical data', () => {
  const before = getState().requests;
  const patch = changedOnly({ requests: JSON.parse(JSON.stringify(before)) });
  expect(patch).toEqual({});
});

it('keeps fields whose content really changed', () => {
  const patch = changedOnly({ favorites: ['office-1'] });
  expect(patch).toEqual({ favorites: ['office-1'] });
});

it('does not notify screens when nothing changed', () => {
  let calls = 0; const stop = subscribe(() => { calls++; });
  setState((s) => ({ tasks: s.tasks }));
  expect(calls).toBe(0);
  setState(() => ({ favorites: ['x'] }));
  expect(calls).toBe(1);
  stop();
});

it('uses custom admin option labels from the app state when translating', () => {
  setState(() => ({ catalogOptions: [{ id: 'type:duplex', kind: 'type', label_ar: 'دوبلكس', label_en: 'Duplex', label_ur: 'ڈوپلیکس', parent: '', active: true }] }));
  expect(translate('دوبلكس', 'en')).toBe('Duplex');
  expect(translate('دوبلكس', 'ur')).toBe('ڈوپلیکس');
  expect(translate('دوبلكس', 'ar')).toBe('دوبلكس');
});
