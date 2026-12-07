import { afterEach, describe, expect, it, vi } from 'vitest';
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
describe('shared public site origin', () => {
  it('keeps the existing domain when no override is provided', async () => {
    vi.stubEnv('VITE_SITE_URL', ''); vi.stubEnv('SSR', false); vi.resetModules();
    expect((await import('./site')).SITE_URL).toBe('https://safqa.website');
  });
  it('uses one configured origin without a trailing slash', async () => {
    vi.stubEnv('VITE_SITE_URL', 'https://safqa.example/'); vi.resetModules();
    expect((await import('./site')).SITE_URL).toBe('https://safqa.example');
  });
});