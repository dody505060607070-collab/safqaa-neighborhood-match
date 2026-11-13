import { expect, it } from 'vitest';
import { notificationRecipient } from './notification-recipient';
it('sends office requests to the number nominated by the office', () => {
  expect(notificationRecipient('+966558654332', '201222576172')).toBe('+966558654332');
});
it('supports non-Saudi office delivery numbers', () => {
  expect(notificationRecipient('+201222576172', '966558654332')).toBe('+201222576172');
});
it('uses confirmed account number when no office delivery number exists', () => {
  expect(notificationRecipient('', '966558654332')).toBe('+966558654332');
});