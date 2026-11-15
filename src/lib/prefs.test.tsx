import { expect, it } from 'vitest';
import { currentLang, currentTheme, langDirection, loadUiPrefs, translate, translateNode } from './prefs';
it('uses right-to-left for Arabic and Urdu, left-to-right for English', () => {
  expect(langDirection('ar')).toBe('rtl'); expect(langDirection('ur')).toBe('rtl'); expect(langDirection('en')).toBe('ltr');
});
it('preserves the submitted option value when its visible label is translated', () => {
  const result = translateNode(<option>الرياض</option>, 'en') as React.ReactElement<{ value: string }>;
  expect(result.props.value).toBe('الرياض');
});
it('preserves user-authored content across language changes', () => {
  const node = <span data-user-content>الطلبات</span>;
  expect(translateNode(node, 'en')).toBe(node);
});
it('translates nested UI strings rather than only plain button text', () => {
  const result = translateNode(<span><b>الرئيسية</b></span>, 'en');
  expect((result as React.ReactElement<{ children: React.ReactElement<{ children: string }> }>).props.children.props.children).toBe('Home');
});
it('opens in the night theme for everyone, even if an older version saved the day theme', () => {
  localStorage.clear();
  localStorage.setItem('safqa-ui-v1', JSON.stringify({ lang: 'en', theme: 'light' }));
  loadUiPrefs();
  expect(currentTheme()).toBe('dark');
  expect(currentLang()).toBe('en');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
});

it('translates sentences with numbers through {0} templates', () => {
  expect(translate('تحديث على تذكرتك TK-1', 'en')).toBe('Update on your ticket TK-1');
  expect(translate('30 يوم (منها 14 مجانية)', 'en')).toBe('30 days (14 free)');
});
it('translates joined labels piece by piece', () => {
  expect(translate('الرئيسية · طلباتي', 'en')).toBe('Home · My requests');
});
it('leaves Arabic untouched for Arabic', () => { expect(translate('تعاقد معنا', 'ar')).toBe('تعاقد معنا'); });
it('has Urdu for the office sign-up button', () => { expect(translate('تعاقد معنا', 'ur')).not.toBe('تعاقد معنا'); });
