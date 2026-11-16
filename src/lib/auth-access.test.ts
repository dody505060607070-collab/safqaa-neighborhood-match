import { expect, it } from 'vitest';
import { needsPhoneCompletion, accountDestination, accountRole } from './auth-access';
it('does not block a verified administrative account on phone profile completion', () => { expect(needsPhoneCompletion('verified-account', null, 'admin')).toBe(false); });
it('requires phone completion for regular signed-in accounts', () => { expect(needsPhoneCompletion('verified-account', null, 'client')).toBe(true); });
it('owner always lands on administration after verified sign in', () => { expect(accountDestination('admin', 'none', '/home')).toBe('/admin'); });
it('approved office returns to its own dashboard', () => { expect(accountDestination('office', 'approved')).toBe('/office/home'); });
it('pending office opens registration status', () => { expect(accountDestination('office', 'pending')).toBe('/office/verification'); });
it('new office can explore before registration', () => { expect(accountDestination('office', 'none')).toBe('/partner'); });
it('customer cannot return to an office or admin destination', () => { expect(accountDestination('client', 'none', '/office/home')).toBe('/home'); expect(accountDestination('client', 'none', '/admin')).toBe('/home'); });
it('return destination cannot be an external URL or auth loop', () => { expect(accountDestination('client', 'none', '//example.com')).toBe('/home'); expect(accountDestination('client', 'none', '/auth/verify')).toBe('/home'); });
it('real office record restores office account even on a new device', () => { expect(accountRole(false, undefined, true, 'client')).toBe('office'); });
it('client editable admin role never grants administration', () => { expect(accountRole(false, 'admin', false, 'admin')).toBe('client'); });
it('a customer converted to an office by the admin opens as an office', () => { expect(accountRole(false, 'client', true)).toBe('office'); });
it('choosing office before sign-in opens an office account even if it was saved as a customer before', () => { expect(accountRole(false, 'client', false, 'office', true)).toBe('office'); });
it('choosing customer before sign-in opens a customer account even if office was chosen before', () => { expect(accountRole(false, 'office', false, 'client', true)).toBe('client'); });
it('an explicit customer choice never hides a real office record', () => { expect(accountRole(false, 'client', true, 'client', true)).toBe('office'); });

it('admin switching an office back to a seeker beats the stale saved office choice', () => { expect(accountRole(false, 'office', false, null, false, true)).toBe('client'); });
it('admin switching a seeker to an office wins once the office record exists', () => { expect(accountRole(false, 'client', true, null, false, true)).toBe('office'); });
