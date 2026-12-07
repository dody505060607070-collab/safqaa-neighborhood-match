import { createPrivateKey, sign } from 'node:crypto';
import { notificationPath, PUSH_CHANNEL, staleApns, staleFcm } from './push-rules';

type Env = Record<string, string | undefined>;
type Notification = { title: string; body: string | null; link: string | null };
export type DeliveryResult = 'sent' | 'stale' | 'skipped' | 'failed';
type ServiceAccount = { project_id: string; client_email: string; private_key: string };
let oauth: { source: string; token: string; expires: number } | undefined;
let pendingOauth: { source: string; promise: Promise<string> } | undefined;
const b64 = (value: string | Buffer) => Buffer.from(value).toString('base64url');
export function decodeSecret(value: string) {
  return value.trim().startsWith('{') || value.includes('-----BEGIN') ? value : Buffer.from(value.trim(), 'base64').toString('utf8');
}
export function signedJwt(alg: 'RS256' | 'ES256', claims: Record<string, string | number>, key: string, kid?: string) {
  const input = `${b64(JSON.stringify({ alg, typ: 'JWT', ...(kid ? { kid } : {}) }))}.${b64(JSON.stringify(claims))}`;
  const signature = sign('sha256', Buffer.from(input), { key: createPrivateKey(key.replace(/\\n/g, '\n')), ...(alg === 'ES256' ? { dsaEncoding: 'ieee-p1363' as const } : {}) });
  return `${input}.${b64(signature)}`;
}
async function accessToken(source: string, account: ServiceAccount) {
  if (oauth?.source === source && oauth.expires > Date.now()) return oauth.token;
  if (pendingOauth?.source === source) return pendingOauth.promise;
  const promise = (async () => {
    const now = Math.floor(Date.now() / 1000);
    const assertion = signedJwt('RS256', { iss: account.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }, account.private_key);
    const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(15000) });
    if (!response.ok) { const text = await response.text(); console.error(`FCM OAuth [${response.status}]: ${text}`); throw new Error('FCM authorization failed'); }
    const result = await response.json() as { access_token?: string; expires_in?: number };
    if (!result.access_token) throw new Error('Missing FCM access token');
    oauth = { source, token: result.access_token, expires: Date.now() + Math.min(3000, (result.expires_in ?? 3600) - 60) * 1000 };
    return result.access_token;
  })();
  pendingOauth = { source, promise };
  try { return await promise; } finally { if (pendingOauth?.promise === promise) pendingOauth = undefined; }
}
export function hasPushProvider(env: Env) {
  return Boolean(env['FCM_SERVICE_ACCOUNT_JSON'] || (env['APNS_KEY_P8'] && env['APNS_KEY_ID'] && env['APNS_TEAM_ID']) || (env['LOVABLE_API_KEY'] && env['FIREBASE_MESSAGING_API_KEY']));
}
export async function deliverPush(env: Env, token: string, platform: string, n: Notification): Promise<DeliveryResult> {
  const path = notificationPath(n.link);
  try {
    if (platform === 'ios') {
      const p8 = env['APNS_KEY_P8'], kid = env['APNS_KEY_ID'], team = env['APNS_TEAM_ID'];
      if (!p8 || !kid || !team) return 'skipped'; // APNs tokens are never FCM tokens.
      // HTTP/2 is for the owner's Node VPS. Workers safely skip this unsupported transport.
      if (typeof process === 'undefined' || process.release?.name !== 'node' || process.versions['workerd']) return 'skipped';
      const { connect } = await import('node:http2');
      const jwt = signedJwt('ES256', { iss: team, iat: Math.floor(Date.now() / 1000) }, decodeSecret(p8), kid);
      return await new Promise<DeliveryResult>((resolve) => {
        const client = connect(env['APNS_ENV'] === 'sandbox' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com');
        let settled = false;
        const finish = (result: DeliveryResult) => { if (settled) return; settled = true; client.destroy(); resolve(result); };
        client.setTimeout(15000, () => finish('failed'));
        client.on('error', () => finish('failed'));
        const req = client.request({ ':method': 'POST', ':path': `/3/device/${encodeURIComponent(token)}`, authorization: `bearer ${jwt}`, 'apns-topic': env['APNS_BUNDLE_ID'] || 'com.safqa.app', 'apns-push-type': 'alert', 'apns-priority': '10', 'content-type': 'application/json' });
        let status = 0, body = '';
        req.on('response', (headers) => { status = Number(headers[':status']); });
        req.setEncoding('utf8'); req.on('data', (chunk: string) => { body += chunk; });
        req.on('error', () => finish('failed'));
        req.on('end', () => { if (status !== 200) console.error(`APNs send [${status}]: ${body}`); finish(status === 200 ? 'sent' : staleApns(status, body) ? 'stale' : 'failed'); });
        req.end(JSON.stringify({ aps: { alert: { title: n.title, body: n.body ?? '' }, sound: 'default' }, path }));
      });
    }
    const source = env['FCM_SERVICE_ACCOUNT_JSON'];
    let url: string, headers: Record<string, string>;
    if (platform === 'android' && source) {
      const account = JSON.parse(decodeSecret(source)) as ServiceAccount;
      if (!account.project_id || !account.client_email || !account.private_key) throw new Error('Incomplete FCM service account');
      url = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`;
      headers = { Authorization: `Bearer ${await accessToken(source, account)}`, 'Content-Type': 'application/json' };
    } else {
      const key = env['LOVABLE_API_KEY'], fcm = env['FIREBASE_MESSAGING_API_KEY'];
      if (!key || !fcm) return 'skipped';
      url = 'https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send';
      headers = { Authorization: `Bearer ${key}`, 'X-Connection-Api-Key': fcm, 'Content-Type': 'application/json' };
    }
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ message: { token, notification: { title: n.title, body: n.body ?? '' }, android: { notification: { channel_id: PUSH_CHANNEL, sound: 'default' } }, data: { path } } }), signal: AbortSignal.timeout(15000) });
    if (response.ok) return 'sent';
    const body = await response.text(); console.error(`FCM send [${response.status}]: ${body}`);
    return staleFcm(response.status, body) ? 'stale' : 'failed';
  } catch (error) { console.error('Push provider failed', error instanceof Error ? error.message : 'Unknown error'); return 'failed'; }
}