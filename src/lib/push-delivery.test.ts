import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateKeyPairSync, verify } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { decodeSecret, deliverPush, hasPushProvider, signedJwt } from './push-delivery.server';

const transport = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock('node:http2', () => ({ connect: transport.connect }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const notification = { title: 'Test offer', body: 'New message', link: '/messages/test' };

describe('direct native delivery', () => {
  it('accepts raw JSON and base64 without corrupting PEM escapes', () => {
    const json = JSON.stringify({ private_key: 'line1\nline2' });
    expect(JSON.parse(decodeSecret(json)).private_key).toBe('line1\nline2');
    expect(decodeSecret(Buffer.from(json).toString('base64'))).toBe(json);
  });
  it('signs RS256 JWTs that verify against the service-account key', () => {
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwt = signedJwt('RS256', { iss: 'test', exp: 3600 }, pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString());
    const parts = jwt.split('.'); const signature = parts[2];
    if (!signature) throw new Error('Missing signature');
    expect(verify('sha256', Buffer.from(parts.slice(0, 2).join('.')), pair.publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
  });
  it('uses 64-byte P1363 ES256 signatures for APNs', () => {
    const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const jwt = signedJwt('ES256', { iss: 'TEAM', iat: 100 }, pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), 'KEY');
    const parts = jwt.split('.'); const signature = parts[2]; if (!signature) throw new Error('Missing signature');
    expect(Buffer.from(signature, 'base64url').length).toBe(64);
    expect(verify('sha256', Buffer.from(parts.slice(0, 2).join('.')), { key: pair.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
  });
  it('sends Android FCM directly with the required channel and caches OAuth for 50 minutes', async () => {
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const env = { FCM_SERVICE_ACCOUNT_JSON: JSON.stringify({ project_id: 'test-project', client_email: 'test@example.test', private_key: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }) };
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ access_token: 'test-access', expires_in: 3600 })).mockResolvedValue(Response.json({ name: 'accepted' }));
    vi.stubGlobal('fetch', fetcher);
    expect(await deliverPush(env, 'android-device', 'android', notification)).toBe('sent');
    expect(await deliverPush(env, 'android-device', 'android', notification)).toBe('sent');
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls[0]?.[0]).toBe('https://oauth2.googleapis.com/token');
    expect(fetcher.mock.calls[1]?.[0]).toBe('https://fcm.googleapis.com/v1/projects/test-project/messages:send');
    const body = JSON.parse(fetcher.mock.calls[1]?.[1]?.body ?? '{}');
    expect(body.message.android.notification).toEqual({ channel_id: 'safqa_default', sound: 'default' });
    expect(body.message.data.path).toBe('/messages/test');
  });
  it('silently skips missing iOS configuration, never sending APNs tokens through FCM', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect(await deliverPush({ LOVABLE_API_KEY: 'test', FIREBASE_MESSAGING_API_KEY: 'test' }, 'apns-token', 'ios', notification)).toBe('skipped');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('retains gateway delivery as Android fallback only when both keys exist', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ name: 'accepted' })); vi.stubGlobal('fetch', fetcher);
    expect(await deliverPush({}, 'token', 'android', notification)).toBe('skipped');
    expect(hasPushProvider({ LOVABLE_API_KEY: 'test' })).toBe(false);
    expect(await deliverPush({ LOVABLE_API_KEY: 'test', FIREBASE_MESSAGING_API_KEY: 'connection' }, 'token', 'android', notification)).toBe('sent');
    expect(fetcher.mock.calls[0]?.[0]).toBe('https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send');
  });
  it('sends raw APNs tokens over HTTP2 using sandbox, topic, alert and sound', async () => {
    const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const request = Object.assign(new EventEmitter(), { setEncoding: vi.fn(), end: vi.fn() });
    request.end.mockImplementation(() => { request.emit('response', { ':status': 200 }); request.emit('end'); });
    const client = Object.assign(new EventEmitter(), { setTimeout: vi.fn(), request: vi.fn((_headers: Record<string, string>) => request), destroy: vi.fn() });
    transport.connect.mockReturnValue(client);
    expect(await deliverPush({ APNS_KEY_P8: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), APNS_KEY_ID: 'KEY', APNS_TEAM_ID: 'TEAM', APNS_ENV: 'sandbox' }, 'raw-apns', 'ios', notification)).toBe('sent');
    expect(transport.connect).toHaveBeenCalledWith('https://api.sandbox.push.apple.com');
    expect(client.request.mock.calls[0]?.[0]).toMatchObject({ ':path': '/3/device/raw-apns', 'apns-topic': 'com.safqa.app', 'apns-push-type': 'alert' });
    expect(JSON.parse(request.end.mock.calls[0]?.[0] ?? '{}')).toEqual({ aps: { alert: { title: 'Test offer', body: 'New message' }, sound: 'default' }, path: '/messages/test' });
  });
});