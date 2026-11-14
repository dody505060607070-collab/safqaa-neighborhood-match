import { expect, it } from 'vitest';
import { langDirection, translateNode } from './prefs';
it('uses right-to-left for Arabic and Urdu, left-to-right for English', () => {
  expect(langDirection('ar')).toBe('rtl'); expect(langDirection('ur')).toBe('rtl'); expect(langDirection('en')).toBe('ltr');
});
it('translates nested UI strings rather than only plain button text', () => {
  const result = translateNode(<span><b>الرئيسية</b></span>, 'en');
  expect((result as React.ReactElement<{ children: React.ReactElement<{ children: string }> }>).props.children.props.children).toBe('Home');
});