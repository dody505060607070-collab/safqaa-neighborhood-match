import { describe, expect, it } from 'vitest';
import { notificationPath, PUSH_CHANNEL, shouldOfferPush, staleApns, staleFcm } from './push-rules';
describe('native push rules', () => {
  it('uses the required Android notification channel', () => expect(PUSH_CHANNEL).toBe('safqa_default'));
  it('allows internal notification destinations only', () => { expect(notificationPath('/messages/123')).toBe('/messages/123'); for (const p of ['//evil.example', '/\\evil.example', 'https://evil.example', null]) expect(notificationPath(p)).toBe('/notifications'); });
  it('removes FCM 404, UNREGISTERED and INVALID_ARGUMENT tokens', () => { expect(staleFcm(404, '')).toBe(true); expect(staleFcm(400, 'UNREGISTERED')).toBe(true); expect(staleFcm(400, 'INVALID_ARGUMENT')).toBe(true); expect(staleFcm(429, '')).toBe(false); });
  it('removes APNs 410, BadDeviceToken and Unregistered tokens', () => { expect(staleApns(410, '')).toBe(true); expect(staleApns(400, 'BadDeviceToken')).toBe(true); expect(staleApns(400, 'Unregistered')).toBe(true); expect(staleApns(403, 'InvalidProviderToken')).toBe(false); });
  it('offers permission after a client request, not before', () => { expect(shouldOfferPush('client', 0, 'none')).toBe(false); expect(shouldOfferPush('client', 1, 'none')).toBe(true); });
  it('offers office permission only after approval', () => { expect(shouldOfferPush('office', 0, 'pending')).toBe(false); expect(shouldOfferPush('office', 0, 'approved')).toBe(true); expect(shouldOfferPush('admin', 0, 'approved')).toBe(false); });
});