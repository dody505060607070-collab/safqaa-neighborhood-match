// @vitest-environment jsdom
import { it, expect } from 'vitest';
import { applyDomLanguage, markHydrated } from './dom-translate';

it('translates rendered text and restores Arabic when switching back', async () => {
  document.body.innerHTML = '<p id="a">الرئيسية</p><p id="u" data-user-content>الرئيسية</p><input id="i" placeholder="الرئيسية">';
  markHydrated(); await new Promise((r) => requestAnimationFrame(r)); applyDomLanguage('en');
  expect(document.getElementById('a')!.textContent).toBe('Home');
  expect(document.getElementById('u')!.textContent).toBe('الرئيسية');
  expect(document.getElementById('i')!.getAttribute('placeholder')).toBe('Home');
  document.getElementById('a')!.firstChild!.nodeValue = 'طلباتي';
  await new Promise((r) => setTimeout(r, 0));
  expect(document.getElementById('a')!.textContent).toBe('My requests');
  applyDomLanguage('ar');
  expect(document.getElementById('a')!.textContent).toBe('طلباتي');
});
