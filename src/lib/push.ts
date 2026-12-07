import { Capacitor } from "@capacitor/core";
import { supabase } from "@/integrations/supabase/client";
import { notificationPath, PUSH_CHANNEL } from './push-rules';

export type PushResult = "registered" | "web-unsupported" | "denied" | "signed-out" | "error";

const TOKEN_KEY = 'safqa-device-push-token';
const OFF_KEY = 'safqa-device-push-disabled';
let listeners: Promise<void> | undefined;
let registration: Promise<PushResult> | undefined;
let complete: ((result: PushResult) => void) | undefined;
let generation = 0;

/** Installed before registering, including cold starts; never install duplicate listeners. */
export async function startPush() {
  if (!Capacitor.isNativePlatform()) return;
  if (listeners) return listeners;
  listeners = (async () => {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    await PushNotifications.addListener('registration', async ({ value }) => {
      const current = generation;
      try {
        const { data } = await supabase.auth.getUser();
        if (!data.user || localStorage.getItem(OFF_KEY)) { complete?.('signed-out'); return; }
        const uid = data.user.id;
        const old = localStorage.getItem(TOKEN_KEY);
        if (old && old !== value) await supabase.from('push_tokens').delete().eq('token', old).eq('user_id', uid);
        const { error } = await supabase.from('push_tokens').upsert({ token: value, user_id: uid, platform: Capacitor.getPlatform(), updated_at: new Date().toISOString() });
        if (current !== generation) { await supabase.from('push_tokens').delete().eq('token', value).eq('user_id', uid); complete?.('signed-out'); return; }
        if (!error) localStorage.setItem(TOKEN_KEY, value);
        complete?.(error ? 'error' : 'registered');
      } catch { complete?.('error'); }
    });
    await PushNotifications.addListener('registrationError', () => complete?.('error'));
    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      window.location.assign(notificationPath(action.notification.data?.path));
    });
    if (Capacitor.getPlatform() === 'android') await PushNotifications.createChannel({ id: PUSH_CHANNEL, name: 'إشعارات صفقة', importance: 5, sound: 'default', vibration: true });
  })();
  return listeners;
}
async function registerDevice(): Promise<PushResult> {
  if (registration) return registration;
  registration = new Promise<PushResult>((resolve) => {
    const timer = setTimeout(() => complete?.('error'), 20000);
    complete = (result) => { clearTimeout(timer); complete = undefined; registration = undefined; resolve(result); };
    void import('@capacitor/push-notifications').then(({ PushNotifications }) => PushNotifications.register()).catch(() => complete?.('error'));
  });
  return registration;
}
/** Silent startup refresh never asks for permission. */
export async function refreshPush() {
  if (!Capacitor.isNativePlatform() || localStorage.getItem(OFF_KEY)) return;
  await startPush();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  if ((await PushNotifications.checkPermissions()).receive === 'granted') await registerDevice();
}
export async function enablePush(): Promise<PushResult> {
  if (!Capacitor.isNativePlatform()) return 'web-unsupported';
  try {
    await startPush();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return 'signed-out';
    const { PushNotifications } = await import('@capacitor/push-notifications');
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive !== 'granted') permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return 'denied';
    localStorage.removeItem(OFF_KEY);
    return await registerDevice();
  } catch { return 'error'; }
}
/** Removes only this device, not the user's other phones. Must run before sign-out. */
export async function clearPushTokens(userId: string) {
  generation++;
  complete?.('signed-out');
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    const { error } = await supabase.from('push_tokens').delete().eq('user_id', userId).eq('token', token);
    if (error) throw error;
    localStorage.removeItem(TOKEN_KEY);
  }
}
export async function disablePush(userId: string) {
  localStorage.setItem(OFF_KEY, '1');
  await clearPushTokens(userId);
}
