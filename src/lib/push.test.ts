import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ native: true, permission: 'granted', listeners: new Map<string, (event: any) => unknown>(), add: vi.fn(), requestPermissions: vi.fn(), register: vi.fn(), channel: vi.fn(), upsert: vi.fn(async () => ({ error: null })), eq: vi.fn(), user: { id: 'user-one' } }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => mocks.native, getPlatform: () => 'android' } }));
vi.mock('@capacitor/push-notifications', () => ({ PushNotifications: {
  addListener: async (name: string, cb: (event: any) => unknown) => { mocks.add(name); mocks.listeners.set(name, cb); },
  createChannel: mocks.channel, checkPermissions: async () => ({ receive: mocks.permission }), requestPermissions: mocks.requestPermissions, register: mocks.register,
} }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getUser: async () => ({ data: { user: mocks.user } }) }, from: () => ({ upsert: mocks.upsert, delete: () => ({ eq: (key: string, value: string) => { mocks.eq(key, value); return { eq: async (k: string, v: string) => { mocks.eq(k, v); return { error: null }; } }; } }) }) } }));
beforeEach(() => { vi.resetModules(); vi.clearAllMocks(); localStorage.clear(); mocks.native = true; mocks.permission = 'granted'; mocks.listeners.clear(); mocks.register.mockImplementation(async () => { await mocks.listeners.get('registration')?.({ value: 'device-token' }); }); });
afterEach(() => vi.restoreAllMocks());
describe('native push lifecycle', () => {
  it('installs all three listeners only once at startup and creates the Android high-importance channel', async () => {
    const { startPush } = await import('./push'); await startPush(); await startPush();
    expect(mocks.add.mock.calls.map(call => call[0])).toEqual(['registration', 'registrationError', 'pushNotificationActionPerformed']);
    expect(mocks.channel).toHaveBeenCalledWith({ id: 'safqa_default', name: 'إشعارات صفقة', importance: 5, sound: 'default', vibration: true });
  });
  it('silently refreshes a signed-in device with granted permission', async () => {
    const { refreshPush } = await import('./push'); await refreshPush();
    expect(mocks.requestPermissions).not.toHaveBeenCalled();
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'user-one', token: 'device-token', platform: 'android' }));
  });
  it('does not request permission or register during startup when permission is not granted', async () => {
    mocks.permission = 'prompt'; const { refreshPush } = await import('./push'); await refreshPush();
    expect(mocks.requestPermissions).not.toHaveBeenCalled(); expect(mocks.register).not.toHaveBeenCalled();
  });
  it('removes only the current device token on sign-out', async () => {
    localStorage.setItem('safqa-device-push-token', 'current-device'); const { clearPushTokens } = await import('./push'); await clearPushTokens('user-one');
    expect(mocks.eq.mock.calls).toEqual([['user_id', 'user-one'], ['token', 'current-device']]);
    expect(localStorage.getItem('safqa-device-push-token')).toBeNull();
  });
  it('disabling the privacy toggle removes this token and prevents silent registration', async () => {
    localStorage.setItem('safqa-device-push-token', 'current-device'); const { disablePush, refreshPush } = await import('./push'); await disablePush('user-one'); await refreshPush();
    expect(mocks.register).not.toHaveBeenCalled(); expect(mocks.eq).toHaveBeenCalledWith('token', 'current-device');
  });
  it('keeps browser registration unavailable', async () => {
    mocks.native = false; const { enablePush } = await import('./push'); expect(await enablePush()).toBe('web-unsupported'); expect(mocks.register).not.toHaveBeenCalled();
  });
});