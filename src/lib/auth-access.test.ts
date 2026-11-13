import { expect, it } from 'vitest';
import { needsPhoneCompletion } from './auth-access';
it('does not block a verified administrative account on phone profile completion', () => { expect(needsPhoneCompletion('verified-account', null, 'admin')).toBe(false); });
it('requires phone completion for regular signed-in accounts', () => { expect(needsPhoneCompletion('verified-account', null, 'client')).toBe(true); });